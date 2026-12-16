# HireShield AI

HireShield is a local-first job-posting screening prototype. It combines a model trained on the supplied `jobguard_ai_cleaned_dataset_800.csv`, independent text and domain rules, a user-submitted LinkedIn URL format check, and explicit verification guidance. It does not declare employers fraudulent or verify them against external services.

## Requirements

- Python 3.10+ (tested with Python 3.13)
- Node.js 20+
- Internet access for the first dependency installation
- Optional for scanned images: Tesseract OCR installed locally. Selectable PDF text is extracted with PyMuPDF.

## Run on Windows

Open PowerShell in this project folder.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe backend\train.py
.\.venv\Scripts\python.exe backend\run.py
```

In a second terminal:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173`. The API listens at `http://127.0.0.1:5000/api`. The dev server binds to loopback; CORS allows only `http://localhost:5173` by default. Change `FRONTEND_ORIGIN` in `.env` if needed.

## Dataset and model

The supplied CSV remains in the project root and is never modified. The trainer checks for the `label` column and the two expected classes (`FAKE`, `GENUINE`), handles missing cells, reports exact and high-overlap duplicate findings, and uses a seeded held-out split. TF-IDF is part of a scikit-learn Pipeline and is fit only on training rows. If near-duplicate text is detected, a grouped split keeps those rows together. The model is class-weighted Logistic Regression; `FAKE` is the positive class.

Training writes an ignored `backend/models/fraud_pipeline.joblib` artifact and `backend/models/metrics.json`. The Methodology page reads the actual held-out accuracy, fake-class precision/recall/F1, ROC-AUC, PR-AUC, and confusion matrix from the backend. A single split on this dataset is a prototype evaluation, not an independent benchmark. The raw Logistic Regression scores are **not calibrated probabilities**.

The prediction screen's 0–100 index is calculated as `65% raw model score + 35% capped rule score`. It is a screening index, not a probability. Similarity percentages are TF-IDF text similarity to FAKE-labeled examples from the supplied data; they are not fraud probabilities.

## Features

- Responsive React/Vite interface with a Three.js shield hero, motion preferences, and a static icon fallback when WebGL is unavailable.
- Job text analysis, model-term explanations, rule evidence, similar dataset examples, and contextual recommendations.
- Recruiter email/company website comparison; free-email addresses are low-level indicators, not fraud verdicts.
- Company presence workflow validates only the format and host of a user-provided `linkedin.com/company/...` URL. There is no LinkedIn API integration, page lookup, scraping, or badge verification.
- Offer-letter upload supports PDF text extraction and PNG/JPG/JPEG OCR when both Python `pytesseract` and the Tesseract executable are installed. Files are size-limited, processed in memory, and not stored. Scanned PDFs currently receive a clear unsupported message.
- Analysis history is saved only when the user explicitly opts in. History is local SQLite data and can be opened or deleted from the History page.
- Analysis and verification use user-entered data only; the app makes no network checks against the company, job URL, or recruiter.

## Configuration

Copy `.env.example` to `.env`. Defaults work from the project root. Important settings:

| Variable | Default | Purpose |
| --- | --- | --- |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Single permitted browser origin |
| `DATASET_PATH` | `jobguard_ai_cleaned_dataset_800.csv` | Training CSV path relative to project root |
| `MODEL_PATH` | `backend/models/fraud_pipeline.joblib` | Trained model artifact |
| `METRICS_PATH` | `backend/models/metrics.json` | Evaluation report |
| `DATABASE_PATH` | `backend/data/history.sqlite3` | Opt-in analysis history |
| `MAX_UPLOAD_MB` | `5` | Upload request size limit |

No secrets or API credentials are required. If a LinkedIn integration is added in the future, use an approved API and configured credentials; never represent manual URL validation as an independent lookup.

## API

- `GET /api/health` — model status and actual evaluation metrics.
- `POST /api/analyze` — JSON job analysis. Required: `jobTitle`, `jobDescription`. Optional: `companyName`, `recruiterEmail`, `companyWebsite`, `linkedinUrl`, `postingUrl`, `salaryRange`, `location`, `saveToHistory`.
- `POST /api/company/verify` — validate user-provided company fields and LinkedIn URL structure.
- `POST /api/offer-letter/analyze` — multipart `file` plus optional company context and `saveToHistory`.
- `GET /api/history`, `GET /api/history/<id>`, `DELETE /api/history/<id>` — opt-in local records.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests -q
Set-Location frontend
npm.cmd run build
```

## Architecture

```text
backend/
  app/
    routes.py                 REST API and input checks
    database.py               Parameterized SQLite persistence
    services/
      model_service.py        Dataset training, prediction, explanation, similarity
      risk_service.py         Independent text and score rules
      verification_service.py Local URL/domain checks; no external lookup
      ocr_service.py          In-memory PDF/image text extraction
frontend/
  src/
    pages/                    Landing, analysis, company, history, methodology
    components/               Shared shell, results, WebGL shield scene
    services/api.ts            Typed HTTP client
```

## Limitations and responsible use

This project is a student prototype using one small dataset. Dataset representativeness and labels have not been independently audited. Model false negatives and false positives are possible. Score contributions are heuristic. Domain similarity is not proof of identity, a LinkedIn company page does not authenticate a posting, and a clean result cannot guarantee safety. Verify offers through contact details independently obtained from the employer's official website. Never pay an upfront recruitment fee or share sensitive financial credentials based only on an online posting.

