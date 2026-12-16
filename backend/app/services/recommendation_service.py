def build_recommendations(indicators):
    ids = {item["id"] for item in indicators}
    recommendations = []
    if ids & {"upfront_payment", "training_fee"}:
        recommendations.append(
            "Do not pay recruitment, registration, placement, or training fees before independently verifying the employer."
        )
    if "sensitive_data" in ids:
        recommendations.append(
            "Avoid sharing banking credentials, one-time codes, or identity documents until the employer and process are verified."
        )
    if ids & {"domain_mismatch", "free_email"}:
        recommendations.append(
            "Contact the company using details found independently on its official website, not only the contact in the posting."
        )
    if "urgency" in ids:
        recommendations.append(
            "Pause before acting on a deadline; verify the role and recruiter through a separate trusted channel."
        )
    if not recommendations:
        recommendations.append(
            "Verify the role on the employer's official careers page and confirm the recruiter's identity independently."
        )
    recommendations.append(
        "Treat this assessment as a screening aid, not a finding of fraud; confirm important claims with the employer."
    )
    return recommendations

