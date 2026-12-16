import { FormEvent, useState } from "react";
import { ArrowUpRight, BadgeCheck, ExternalLink, LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { api } from "../services/api";

type Verification = {
  companyName: string;
  status: string;
  linkedinUrl: string | null;
  verificationBadge: string;
  officialWebsite: string | null;
  evidence: string;
  source: string;
  limitations: string[];
  domainCheck: { domainsMatch: boolean | null; note: string; emailDomain: string | null; websiteDomain: string | null };
};

export default function Company() {
  const [values, setValues] = useState({ companyName: "", linkedinUrl: "", companyWebsite: "", recruiterEmail: "" });
  const [result, setResult] = useState<Verification | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      setResult(await api.verifyCompany(values) as Verification);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Company check unavailable.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="page wrap narrow-page">
      <div className="page-heading"><div className="eyebrow">COMPANY PRESENCE</div><h1>Check the source.<br /><span>Not just the story.</span></h1><p>Validate a profile URL and compare the domains you provide. HireShield does not access or scrape LinkedIn.</p></div>
      <form className="card company-form" onSubmit={submit}>
        <label>Company name<input required value={values.companyName} onChange={(e) => setValues({ ...values, companyName: e.target.value })} placeholder="Company as claimed" /></label>
        <label>LinkedIn company URL<input type="url" value={values.linkedinUrl} onChange={(e) => setValues({ ...values, linkedinUrl: e.target.value })} placeholder="https://www.linkedin.com/company/…" /></label>
        <div className="form-row"><label>Official website<input type="url" value={values.companyWebsite} onChange={(e) => setValues({ ...values, companyWebsite: e.target.value })} placeholder="https://company.com" /></label><label>Recruiter email<input type="email" value={values.recruiterEmail} onChange={(e) => setValues({ ...values, recruiterEmail: e.target.value })} placeholder="name@company.com" /></label></div>
        {error && <p className="error-message">{error}</p>}
        <button className="button button-primary" disabled={loading}>{loading ? <LoaderCircle className="spin" size={17} /> : <Search size={16} />} Check details</button>
      </form>
      {result && <section className="card verification-result">
        <div className="verification-status"><div className="feature-icon"><BadgeCheck size={21} /></div><div><div className="card-kicker">PRESENCE STATUS</div><h2>{result.status}</h2></div></div>
        <p>{result.evidence}</p>
        <dl className="verification-facts"><div><dt>Company</dt><dd>{result.companyName}</dd></div><div><dt>Badge status</dt><dd>{result.verificationBadge}</dd></div><div><dt>Recruiter / website domains</dt><dd>{result.domainCheck.emailDomain ?? "—"} {result.domainCheck.domainsMatch === true ? "match" : result.domainCheck.domainsMatch === false ? "do not match" : "not compared"} {result.domainCheck.websiteDomain && `· ${result.domainCheck.websiteDomain}`}</dd></div><div><dt>Source</dt><dd>{result.source}</dd></div></dl>
        <p className="verification-note">{result.domainCheck.note}</p>
        <ul className="limitations-list">{result.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
        <div className="verification-links">{result.linkedinUrl && <a href={result.linkedinUrl} target="_blank" rel="noreferrer">Open user-provided LinkedIn page <ExternalLink size={14} /></a>}{result.officialWebsite && <a href={result.officialWebsite} target="_blank" rel="noreferrer">Open provided company website <ArrowUpRight size={14} /></a>}</div>
      </section>}
      <div className="info-callout"><ShieldCheck size={17} /><span>Profile existence alone does not establish that a specific job, recruiter, or offer letter is genuine.</span></div>
    </div>
  );
}

