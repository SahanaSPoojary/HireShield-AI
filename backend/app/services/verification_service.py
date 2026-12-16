import re
from urllib.parse import urlparse

FREE_EMAIL_DOMAINS = {
    "gmail.com",
    "outlook.com",
    "hotmail.com",
    "yahoo.com",
    "icloud.com",
    "proton.me",
    "protonmail.com",
}


def _host(value):
    if not value:
        return ""
    parsed = urlparse(value if "://" in value else f"https://{value}")
    host = (parsed.hostname or "").lower().rstrip(".")
    if host.startswith("www."):
        host = host[4:]
    return host


def check_consistency(email, website):
    email_domain = email.rsplit("@", 1)[-1].lower().strip() if "@" in email else ""
    website_domain = _host(website)
    indicators = []
    same_domain = bool(
        email_domain
        and website_domain
        and (
            email_domain == website_domain
            or email_domain.endswith(f".{website_domain}")
            or website_domain.endswith(f".{email_domain}")
        )
    )
    if email_domain in FREE_EMAIL_DOMAINS:
        indicators.append(
            {
                "id": "free_email",
                "title": "Recruiter uses a free email provider",
                "severity": "low",
                "evidence": email_domain,
                "source": "domain check",
                "points": 4,
            }
        )
    elif email_domain and website_domain and not same_domain:
        indicators.append(
            {
                "id": "domain_mismatch",
                "title": "Recruiter email and company website domains differ",
                "severity": "medium",
                "evidence": f"{email_domain} does not match {website_domain}",
                "source": "domain check",
                "points": 12,
            }
        )
    return {
        "emailDomain": email_domain or None,
        "websiteDomain": website_domain or None,
        "domainsMatch": same_domain if email_domain and website_domain else None,
        "indicators": indicators,
        "note": "A domain mismatch or free email provider is a signal to check, not proof of fraud.",
    }


def verify_company(company_name, linkedin_url="", website="", recruiter_email=""):
    parsed = urlparse(linkedin_url.strip()) if linkedin_url else None
    valid_linkedin = bool(
        parsed
        and parsed.scheme in {"http", "https"}
        and parsed.hostname
        and parsed.hostname.lower() in {"linkedin.com", "www.linkedin.com"}
        and re.match(r"^/company/[^/]+/?$", parsed.path)
    )
    consistency = check_consistency(recruiter_email, website)
    if linkedin_url and valid_linkedin:
        status = "User-provided page"
        evidence = "URL format and host validated; no LinkedIn lookup was performed."
        safe_url = linkedin_url.strip()
    elif linkedin_url:
        status = "Verification inconclusive"
        evidence = "The supplied URL is not a valid linkedin.com/company/ profile URL."
        safe_url = None
    else:
        status = "Lookup unavailable"
        evidence = "No approved LinkedIn API credentials are configured. Use LinkedIn directly to confirm the page."
        safe_url = None
    return {
        "companyName": company_name.strip(),
        "status": status,
        "linkedinUrl": safe_url,
        "verificationBadge": "Not checked",
        "officialWebsite": website.strip() or None,
        "domainCheck": consistency,
        "evidence": evidence,
        "source": "User-provided details and local URL validation",
        "checkedAt": None,
        "limitations": [
            "No LinkedIn page lookup, scraping, or badge verification is performed.",
            "A company page does not prove that a particular job posting is genuine.",
        ],
    }

