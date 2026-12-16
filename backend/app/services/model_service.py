import json
import re
from collections import Counter
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    confusion_matrix,
    precision_recall_fscore_support,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedGroupKFold, train_test_split
from sklearn.pipeline import Pipeline

TEXT_COLUMNS = [
    "job_title",
    "company_profile",
    "location",
    "employment_type",
    "salary_range",
    "job_description",
    "requirements",
    "benefits",
    "experience_level",
    "education_level",
    "industry",
    "has_company_logo",
    "has_company_website",
    "has_screening_questions",
]


def _record_text(row):
    return " ".join(
        f"{column.replace('_', ' ')}: {str(row.get(column, '') or '')}"
        for column in TEXT_COLUMNS
    ).strip()


def _token_sets(texts):
    return [set(re.findall(r"[a-z0-9]+", text.lower())) for text in texts]


def _near_duplicate_groups(texts, threshold=0.9):
    token_sets = _token_sets(texts)
    parents = list(range(len(texts)))
    duplicates = 0

    def find(index):
        while parents[index] != index:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    for left in range(len(token_sets)):
        if not token_sets[left]:
            continue
        for right in range(left + 1, len(token_sets)):
            if not token_sets[right]:
                continue
            union_size = len(token_sets[left] | token_sets[right])
            if not union_size:
                continue
            similarity = len(token_sets[left] & token_sets[right]) / union_size
            if similarity >= threshold:
                duplicates += 1
                parents[find(right)] = find(left)
    return np.array([find(index) for index in range(len(texts))]), duplicates


def train_model(dataset_path, model_path, metrics_path, test_size=0.25, seed=42):
    dataset_path = Path(dataset_path)
    if not dataset_path.is_file():
        raise FileNotFoundError(f"Dataset not found: {dataset_path}")
    frame = pd.read_csv(dataset_path)
    missing_values = {
        str(column): int(count)
        for column, count in frame.isna().sum().items()
        if int(count) > 0
    }
    frame = frame.fillna("")
    if "label" not in frame.columns:
        raise ValueError("Dataset must include one target column named 'label'.")
    labels = frame["label"].astype(str).str.strip().str.upper()
    if set(labels.unique()) != {"FAKE", "GENUINE"}:
        raise ValueError(
            "The label column must contain exactly the classes FAKE and GENUINE."
        )
    available_text = [column for column in TEXT_COLUMNS if column in frame.columns]
    if not available_text:
        raise ValueError("Dataset has no supported job text or metadata columns.")

    texts = frame.apply(_record_text, axis=1).tolist()
    y = (labels == "FAKE").astype(int).to_numpy()
    groups, near_duplicate_pairs = _near_duplicate_groups(texts)
    if near_duplicate_pairs:
        folds = max(2, round(1 / test_size))
        splitter = StratifiedGroupKFold(
            n_splits=folds,
            shuffle=True,
            random_state=seed,
        )
        train_indices, test_indices = next(splitter.split(texts, y, groups))
        split_strategy = "stratified grouped near-duplicate holdout"
    else:
        train_indices, test_indices = train_test_split(
            np.arange(len(texts)),
            test_size=test_size,
            random_state=seed,
            stratify=y,
        )
        split_strategy = "stratified random holdout"
    if len(set(y[train_indices])) < 2 or len(set(y[test_indices])) < 2:
        raise ValueError("The chosen train/test split does not contain both label classes.")

    pipeline = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    lowercase=True,
                    strip_accents="unicode",
                    ngram_range=(1, 2),
                    min_df=2,
                    max_features=40000,
                    sublinear_tf=True,
                    token_pattern=r"(?u)\b[\w$][\w.$%+-]*\b",
                ),
            ),
            (
                "classifier",
                LogisticRegression(
                    class_weight="balanced",
                    max_iter=1500,
                    random_state=seed,
                ),
            ),
        ]
    )
    pipeline.fit([texts[i] for i in train_indices], y[train_indices])
    predictions = pipeline.predict([texts[i] for i in test_indices])
    probabilities = pipeline.predict_proba([texts[i] for i in test_indices])[:, 1]
    precision, recall, f1, _ = precision_recall_fscore_support(
        y[test_indices], predictions, average="binary", pos_label=1, zero_division=0
    )
    matrix = confusion_matrix(y[test_indices], predictions, labels=[0, 1])
    metrics = {
        "dataset": dataset_path.name,
        "rows": int(len(frame)),
        "trainRows": int(len(train_indices)),
        "testRows": int(len(test_indices)),
        "classDistribution": {
            str(label): int(count) for label, count in Counter(labels).items()
        },
        "testClassDistribution": {
            "GENUINE": int((y[test_indices] == 0).sum()),
            "FAKE": int((y[test_indices] == 1).sum()),
        },
        "missingValuesByColumn": missing_values,
        "exactDuplicateRows": int(frame.duplicated().sum()),
        "nearDuplicatePairsAt90Percent": int(near_duplicate_pairs),
        "splitStrategy": split_strategy,
        "positiveClass": "FAKE",
        "accuracy": float(accuracy_score(y[test_indices], predictions)),
        "precisionFake": float(precision),
        "recallFake": float(recall),
        "f1Fake": float(f1),
        "rocAuc": float(roc_auc_score(y[test_indices], probabilities)),
        "prAuc": float(average_precision_score(y[test_indices], probabilities)),
        "confusionMatrix": {
            "labels": ["GENUINE", "FAKE"],
            "values": matrix.tolist(),
        },
        "probabilitiesCalibrated": False,
    }
    artifact = {
        "pipeline": pipeline,
        "columns": available_text,
        "fraud_examples": [
            {
                "title": str(frame.iloc[i].get("job_title", "")),
                "company": str(frame.iloc[i].get("company_profile", "")),
                "text": texts[i],
            }
            for i in range(len(frame))
            if labels.iloc[i] == "FAKE"
        ],
        "metrics": metrics,
    }
    Path(model_path).parent.mkdir(parents=True, exist_ok=True)
    Path(metrics_path).parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(artifact, model_path)
    Path(metrics_path).write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


def load_artifact(model_path):
    path = Path(model_path)
    if not path.is_file():
        raise FileNotFoundError("Model is not trained. Run the backend training command.")
    return joblib.load(path)


def make_prediction(artifact, fields):
    text = _record_text(
        {
            "job_title": fields.get("jobTitle", ""),
            "company_profile": fields.get("companyName", ""),
            "location": fields.get("location", ""),
            "salary_range": fields.get("salaryRange", ""),
            "job_description": fields.get("jobDescription", ""),
            "requirements": fields.get("requirements", ""),
            "benefits": fields.get("benefits", ""),
        }
    )
    pipeline = artifact["pipeline"]
    fraud_score = float(pipeline.predict_proba([text])[0][1])
    coefficient = pipeline.named_steps["classifier"].coef_[0]
    feature_names = pipeline.named_steps["tfidf"].get_feature_names_out()
    transformed = pipeline.named_steps["tfidf"].transform([text])
    weighted = transformed.multiply(coefficient).toarray()[0]
    ranked = np.argsort(weighted)[::-1]
    explanation = [
        {"term": str(feature_names[index]), "direction": "raises concern"}
        for index in ranked
        if weighted[index] > 0
    ][:5]
    return {
        "fraudScore": fraud_score,
        "prediction": "FAKE" if fraud_score >= 0.5 else "GENUINE",
        "explanation": explanation,
        "searchText": text,
    }


def find_similar_fraud(artifact, query, limit=3):
    examples = artifact.get("fraud_examples", [])
    if not examples or not query.strip():
        return []
    vectorizer = artifact["pipeline"].named_steps["tfidf"]
    query_vector = vectorizer.transform([query])
    example_vectors = vectorizer.transform([item["text"] for item in examples])
    scores = (example_vectors @ query_vector.T).toarray().ravel()
    indices = np.argsort(scores)[::-1][:limit]
    return [
        {
            "title": examples[index]["title"] or "Dataset posting",
            "company": examples[index]["company"][:120],
            "similarity": round(float(scores[index]) * 100, 1),
            "source": "FAKE-labeled example in the supplied dataset",
        }
        for index in indices
        if scores[index] > 0
    ]

