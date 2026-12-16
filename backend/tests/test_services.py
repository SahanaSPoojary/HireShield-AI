import io

import pymupdf

from app.services.risk_service import inspect_text
from app.services.verification_service import check_consistency, verify_company


def test_health_returns_dataset_evaluation(client, trained_model):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json["metrics"]["rows"] == trained_model[2]["rows"]
    assert response.json["metrics"]["probabilitiesCalibrated"] is False


def test_cors_allows_vite_loopback_origin(client):
    response = client.options(
        "/api/analyze",
        headers={
            "Origin": "http://127.0.0.1:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert response.headers["Access-Control-Allow-Origin"] == "http://127.0.0.1:5173"


def test_analysis_saves_only_when_explicitly_requested(client):
    payload = {
        "jobTitle": "Operations intern",
        "companyName": "Example Works",
        "jobDescription": "Support operations and coordinate a small team.",
    }
    response = client.post("/api/analyze", json=payload)
    assert response.status_code == 200
    assert response.json["riskScore"] in range(101)
    assert response.json["model"]["probabilityCalibrated"] is False
    assert client.get("/api/history").json == []

    payload["saveToHistory"] = True
    saved = client.post("/api/analyze", json=payload)
    assert saved.status_code == 200
    assert saved.json["historyId"]
    assert len(client.get("/api/history").json) == 1
    assert client.get(f"/api/history/{saved.json['historyId']}").status_code == 200


def test_analysis_rejects_missing_required_text(client):
    response = client.post("/api/analyze", json={"jobTitle": "Analyst"})
    assert response.status_code == 400
    assert "jobDescription" in response.json["error"]


def test_offer_letter_pdf_is_processed_without_saving_file(client):
    document = pymupdf.open()
    page = document.new_page()
    page.insert_text((72, 72), "Employment offer. Pay a registration fee today only.")
    content = document.tobytes()
    document.close()
    response = client.post(
        "/api/offer-letter/analyze",
        data={"file": (io.BytesIO(content), "offer.pdf", "application/pdf")},
        content_type="multipart/form-data",
    )
    assert response.status_code == 200
    assert response.json["document"]["extractionMethod"] == "PyMuPDF"
    assert response.json["document"]["stored"] is False
    assert "upfront_payment" in {item["id"] for item in response.json["indicators"]}


def test_payment_and_urgency_rules_include_evidence():
    indicators, phrases = inspect_text(
        "Pay a registration fee today only to reserve this urgent role."
    )
    assert {item["id"] for item in indicators} == {"upfront_payment", "urgency"}
    assert phrases
    assert all(item["source"] == "rule-based" for item in indicators)


def test_free_email_is_a_low_signal_not_a_fraud_verdict():
    result = check_consistency("applicant@gmail.com", "https://example.org")
    assert result["domainsMatch"] is False
    assert result["indicators"][0]["severity"] == "low"
    assert "not proof" in result["note"]


def test_linkedin_url_is_validated_without_claiming_lookup():
    result = verify_company(
        "Example Co", "https://www.linkedin.com/company/example/", "example.org", ""
    )
    assert result["status"] == "User-provided page"
    assert result["verificationBadge"] == "Not checked"
    assert "no LinkedIn lookup" in result["evidence"]


def test_invalid_linkedin_host_is_rejected():
    result = verify_company(
        "Example Co", "https://linkedin.com.attacker.test/company/example", "", ""
    )
    assert result["status"] == "Verification inconclusive"
    assert result["linkedinUrl"] is None

