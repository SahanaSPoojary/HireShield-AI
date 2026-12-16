import logging

from flask import Blueprint, current_app, jsonify, request

from .database import delete_analysis, get_analysis, list_analyses, save_analysis
from .services.analysis_service import analyze_fields
from .services.model_service import load_artifact
from .services.ocr_service import extract_text
from .services.verification_service import verify_company

api = Blueprint("api", __name__)
logger = logging.getLogger(__name__)
REQUIRED_FIELDS = ("jobTitle", "jobDescription")


def _artifact():
    return load_artifact(current_app.config["MODEL_PATH"])


def _validate_fields(payload):
    if not isinstance(payload, dict):
        return "Request body must be a JSON object."
    for key in REQUIRED_FIELDS:
        if not isinstance(payload.get(key), str) or not payload[key].strip():
            return f"{key} is required."
    if len(payload["jobDescription"]) > 30000:
        return "Job description must be 30,000 characters or fewer."
    for key in (
        "companyName",
        "jobTitle",
        "jobDescription",
        "recruiterEmail",
        "companyWebsite",
        "linkedinUrl",
        "postingUrl",
        "salaryRange",
        "requirements",
        "benefits",
        "location",
    ):
        value = payload.get(key, "")
        if not isinstance(value, str):
            return f"{key} must be a string."
        if len(value) > 30000:
            return f"{key} is too long."
    email = payload.get("recruiterEmail", "")
    if email and ("@" not in email or len(email) > 254):
        return "Enter a valid recruiter email address."
    return None


@api.get("/health")
def health():
    try:
        artifact = _artifact()
        return jsonify(
            {
                "status": "ready",
                "modelAvailable": True,
                "metrics": artifact["metrics"],
                "capabilities": {
                    "linkedinLookup": False,
                    "pdfTextExtraction": True,
                    "imageOcr": "optional; requires local Tesseract",
                },
            }
        )
    except (FileNotFoundError, KeyError) as error:
        return (
            jsonify(
                {
                    "status": "model_not_trained",
                    "modelAvailable": False,
                    "error": str(error),
                }
            ),
            503,
        )


@api.post("/analyze")
def analyze():
    payload = request.get_json(silent=True)
    error = _validate_fields(payload)
    if error:
        return jsonify({"error": error}), 400
    try:
        result = analyze_fields(payload, _artifact())
    except FileNotFoundError as error:
        return jsonify({"error": str(error)}), 503
    except Exception:
        logger.exception("Analysis failed")
        return jsonify({"error": "Analysis failed. Check the backend log for details."}), 500
    if payload.get("saveToHistory") is True:
        result["historyId"] = save_analysis(current_app.config["DATABASE_PATH"], result)
    return jsonify(result)


@api.post("/company/verify")
def company_verify():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get("companyName"), str):
        return jsonify({"error": "companyName is required."}), 400
    for key in ("linkedinUrl", "companyWebsite", "recruiterEmail"):
        if key in payload and not isinstance(payload[key], str):
            return jsonify({"error": f"{key} must be a string."}), 400
    result = verify_company(
        payload["companyName"],
        payload.get("linkedinUrl", ""),
        payload.get("companyWebsite", ""),
        payload.get("recruiterEmail", ""),
    )
    return jsonify(result)


@api.post("/offer-letter/analyze")
def offer_letter_analyze():
    uploaded = request.files.get("file")
    if uploaded is None:
        return jsonify({"error": "Choose an offer letter file."}), 400
    fields = {
        key: request.form.get(key, "")
        for key in (
            "companyName",
            "jobTitle",
            "recruiterEmail",
            "companyWebsite",
            "linkedinUrl",
            "salaryRange",
            "location",
        )
    }
    try:
        text, method = extract_text(uploaded)
    except (ValueError, RuntimeError) as error:
        return jsonify({"error": str(error)}), 400
    fields["jobDescription"] = text
    try:
        result = analyze_fields(fields, _artifact())
    except FileNotFoundError as error:
        return jsonify({"error": str(error)}), 503
    except Exception:
        logger.exception("Offer letter analysis failed")
        return jsonify({"error": "Offer letter analysis failed."}), 500
    result["document"] = {
        "filename": uploaded.filename,
        "extractionMethod": method,
        "extractedTextPreview": text[:1200],
        "stored": False,
    }
    if request.form.get("saveToHistory", "").lower() == "true":
        result["historyId"] = save_analysis(current_app.config["DATABASE_PATH"], result)
    return jsonify(result)


@api.get("/history")
def history_list():
    rows = list_analyses(current_app.config["DATABASE_PATH"])
    return jsonify(
        [
            {
                "id": row["id"],
                "createdAt": row["created_at"],
                "companyName": row["company_name"],
                "jobTitle": row["job_title"],
                "prediction": row["prediction"],
                "riskScore": row["risk_score"],
            }
            for row in rows
        ]
    )


@api.get("/history/<int:analysis_id>")
def history_detail(analysis_id):
    result = get_analysis(current_app.config["DATABASE_PATH"], analysis_id)
    if result is None:
        return jsonify({"error": "Analysis not found."}), 404
    return jsonify(result)


@api.delete("/history/<int:analysis_id>")
def history_delete(analysis_id):
    if not delete_analysis(current_app.config["DATABASE_PATH"], analysis_id):
        return jsonify({"error": "Analysis not found."}), 404
    return jsonify({"deleted": True})

