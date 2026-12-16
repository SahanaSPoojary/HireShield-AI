import re

from .verification_service import check_consistency

RULES = [
    (
        "upfront_payment",
        "Upfront payment request",
        r"\b(registration|application|processing|placement|security|refundable)\s+(fee|deposit|payment)\b|\b(pay|send|transfer)\s+(a\s+)?(fee|deposit|money)\b",
        "high",
        28,
    ),
    (
        "training_fee",
        "Training fee before employment",
        r"\b(training|course|certification)\s+(fee|payment|deposit)\b|\b(pay|purchase)\b.{0,45}\b(training|course|certification)\b",
        "high",
        24,
    ),
    (
        "urgency",
        "Pressure to act immediately",
        r"\b(act now|immediate(ly)?|urgent(ly)?|within \d+ hours|limited (time|slots)|today only)\b",
        "medium",
        12,
    ),
    (
        "sensitive_data",
        "Sensitive personal or financial information",
        r"\b(bank account|credit card|cvv|otp|one.time password|social security|passport number|bank details)\b",
        "high",
        22,
    ),
    (
        "unrealistic_pay",
        "High-pay claim with little experience required",
        r"\b(no experience|no experience required|entry.level)\b.{0,100}\b(\$|₹|€|£)?\s?\d{3,}\s?(k|per month|/month|monthly)\b|\b(\$|₹|€|£)\s?\d{4,}\s?(per day|/day|daily)\b",
        "medium",
        10,
    ),
    (
        "suspicious_contact",
        "Contact through informal messaging only",
        r"\b(whatsapp only|telegram only|text only|message on whatsapp)\b",
        "medium",
        8,
    ),
]


def inspect_text(text):
    findings = []
    phrases = []
    for key, title, pattern, severity, points in RULES:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            evidence = match.group(0)
            findings.append(
                {
                    "id": key,
                    "title": title,
                    "severity": severity,
                    "evidence": evidence,
                    "source": "rule-based",
                    "points": points,
                }
            )
            phrases.append(evidence)
    return findings, list(dict.fromkeys(phrases))


def assess(fields, prediction):
    description = " ".join(
        str(fields.get(key, "") or "")
        for key in ("jobTitle", "jobDescription", "requirements", "benefits", "salaryRange")
    )
    findings, phrases = inspect_text(description)
    consistency = check_consistency(
        fields.get("recruiterEmail", ""),
        fields.get("companyWebsite", ""),
    )
    for item in consistency["indicators"]:
        findings.append(item)

    rule_score = min(100, sum(item["points"] for item in findings))
    model_score = round(prediction["fraudScore"] * 100)
    combined = round(model_score * 0.65 + rule_score * 0.35)
    category = "High" if combined >= 70 else "Elevated" if combined >= 40 else "Lower"
    return {
        "riskScore": combined,
        "riskCategory": category,
        "ruleScore": rule_score,
        "modelScore": model_score,
        "indicators": findings,
        "suspiciousPhrases": phrases,
        "consistency": consistency,
    }

