from .model_service import find_similar_fraud, make_prediction
from .recommendation_service import build_recommendations
from .risk_service import assess
from .verification_service import verify_company


def analyze_fields(fields, artifact):
    prediction = make_prediction(artifact, fields)
    assessment = assess(fields, prediction)
    company = verify_company(
        fields.get("companyName", ""),
        fields.get("linkedinUrl", ""),
        fields.get("companyWebsite", ""),
        fields.get("recruiterEmail", ""),
    )
    return {
        "companyName": fields.get("companyName", "").strip(),
        "jobTitle": fields.get("jobTitle", "").strip(),
        "prediction": prediction["prediction"],
        "riskScore": assessment["riskScore"],
        "riskCategory": assessment["riskCategory"],
        "scoreBreakdown": {
            "modelScore": assessment["modelScore"],
            "ruleScore": assessment["ruleScore"],
            "formula": "65% model score + 35% rule score; screening index, not probability",
        },
        "model": {
            "fraudScore": round(prediction["fraudScore"], 4),
            "probabilityCalibrated": False,
            "explanation": prediction["explanation"],
        },
        "indicators": assessment["indicators"],
        "suspiciousPhrases": assessment["suspiciousPhrases"],
        "companyVerification": company,
        "domainConsistency": assessment["consistency"],
        "similarPostings": find_similar_fraud(
            artifact, prediction["searchText"], limit=3
        ),
        "recommendations": build_recommendations(assessment["indicators"]),
        "limitations": [
            "Model scores are not calibrated probabilities and performance depends on this dataset.",
            "A low-risk result cannot guarantee that a job, employer, or recruiter is legitimate.",
            "External company and LinkedIn information is not independently fetched.",
        ],
    }

