import { FormEvent, useState } from "react";
import { AlertCircle, ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import ResultView from "../components/ResultView";
import { api, type AnalysisResult } from "../services/api";

const initialFields = {
  companyName: "",
  jobTitle: "",
  jobDescription: "",
  companyWebsite: "",
  linkedinUrl: "",
  postingUrl: "",
  salaryRange: "",
  location: "",
};

export default function Analyze() {
  const [fields, setFields] = useState(initialFields);
  const [saveHistory, setSaveHistory] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof initialFields, value: string) => setFields((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.analyze({ ...fields, saveToHistory: saveHistory });
      setResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not analyze this submission.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page wrap">
      <div className="page-heading"><div className="eyebrow">JOB POSTING SCREEN</div><h1>Check the details.<br /><span>Keep control.</span></h1><p>Combine the posting with optional company details. Required details stay on this device unless you explicitly save the result.</p></div>
      <div className="analysis-layout">
        <form className="card analysis-form" onSubmit={submit}>
          <div className="form-section-title"><span>01</span><div><h2>Role details</h2><p>Paste the description as it appeared to you.</p></div></div>
          <div className="form-row"><label>Job title <em>Required</em><input required maxLength={240} value={fields.jobTitle} onChange={(e) => update("jobTitle", e.target.value)} placeholder="e.g. Data analyst intern" /></label><label>Company name<input maxLength={240} value={fields.companyName} onChange={(e) => update("companyName", e.target.value)} placeholder="As listed in the posting" /></label></div>
          <label>Job description <em>Required</em><textarea required maxLength={30000} rows={8} value={fields.jobDescription} onChange={(e) => update("jobDescription", e.target.value)} placeholder="Paste responsibilities, compensation, application instructions, and any other relevant text…" /><span className="field-hint">{fields.jobDescription.length.toLocaleString()} / 30,000 characters</span></label>
          <div className="form-row"><label>Salary or compensation<input maxLength={240} value={fields.salaryRange} onChange={(e) => update("salaryRange", e.target.value)} placeholder="Optional" /></label><label>Location<input maxLength={240} value={fields.location} onChange={(e) => update("location", e.target.value)} placeholder="City, region, or remote" /></label></div>
          <div className="divider" />
          <div className="form-section-title"><span>02</span><div><h2>Verification context</h2><p>Optional details help compare claims. These are not fetched from third parties.</p></div></div>
          <label>Company website<input type="url" maxLength={500} value={fields.companyWebsite} onChange={(e) => update("companyWebsite", e.target.value)} placeholder="https://company.com" /></label>
          <div className="form-row"><label>LinkedIn company URL<input type="url" maxLength={500} value={fields.linkedinUrl} onChange={(e) => update("linkedinUrl", e.target.value)} placeholder="https://linkedin.com/company/…" /></label><label>Job posting URL<input type="url" maxLength={500} value={fields.postingUrl} onChange={(e) => update("postingUrl", e.target.value)} placeholder="Optional reference" /></label></div>
          <label className="consent-row"><input type="checkbox" checked={saveHistory} onChange={(e) => setSaveHistory(e.target.checked)} /><span><b>Save this assessment to local history</b><small>Off by default. History is stored in this app's local SQLite database.</small></span><LockKeyhole size={16} /></label>
          {error && <div className="error-message"><AlertCircle size={17} />{error}</div>}
          <button className="button button-primary form-submit" type="submit" disabled={loading}>{loading ? <><LoaderCircle className="spin" size={17} /> Assessing…</> : <>Analyze job <ArrowRight size={17} /></>}</button>
        </form>
        <aside className="analysis-aside">
          <div className="card aside-card"><div className="aside-index">01 / WHAT IS ANALYZED</div><h3>Multiple independent signals</h3><p>Text model, phrase rules, and similarity to FAKE-labeled rows in your dataset.</p><div className="aside-line" /><div className="aside-index">02 / WHAT IS NOT</div><h3>Not a verdict or background check</h3><p>No LinkedIn scraping, external company lookups, guarantees, or calibrated fraud probabilities.</p></div>
          <div className="privacy-card"><LockKeyhole size={16} /><span><b>Privacy by default</b><small>History requires your explicit consent. Uploaded documents are processed in memory.</small></span></div>
        </aside>
      </div>
      {result && <ResultView result={result} />}
    </div>
  );
}

