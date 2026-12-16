import { motion } from "framer-motion";
import { AlertTriangle, ArrowUpRight, CheckCircle2, ExternalLink, ShieldAlert } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { AnalysisResult } from "../services/api";

export default function ResultView({ result }: { result: AnalysisResult }) {
  const chartData = result.indicators.map((item) => ({
    name: item.title.length > 21 ? `${item.title.slice(0, 19)}…` : item.title,
    points: item.points,
  }));
  return (
    <motion.section className="results-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="result-heading">
        <div>
          <div className="eyebrow"><span className="status-dot" /> ASSESSMENT COMPLETE</div>
          <h2>{result.jobTitle || "Job posting"} <span className="result-company">{result.companyName && `at ${result.companyName}`}</span></h2>
        </div>
        <span className={`prediction-pill ${result.prediction === "FAKE" ? "danger" : "safe"}`}>
          {result.prediction === "FAKE" ? <ShieldAlert size={16} /> : <CheckCircle2 size={16} />}
          {result.prediction === "FAKE" ? "Elevated concern" : "Lower model concern"}
        </span>
      </div>

      <div className="result-grid">
        <article className="card score-card">
          <div className="card-kicker">COMPOSITE RISK INDEX</div>
          <div className="score-gauge" style={{ "--score": `${result.riskScore}%` } as React.CSSProperties}>
            <div className="gauge-inner"><strong>{result.riskScore}</strong><span>/ 100</span></div>
          </div>
          <div className="score-category">{result.riskCategory} risk signals</div>
          <p>Screening index only — not a calibrated probability or fraud finding.</p>
          <div className="score-breakdown">
            <span>Model signal <b>{result.scoreBreakdown.modelScore}</b></span>
            <span>Rule signals <b>{result.scoreBreakdown.ruleScore}</b></span>
          </div>
        </article>

        <article className="card chart-card">
          <div className="card-heading"><div><div className="card-kicker">SIGNAL BREAKDOWN</div><h3>What contributed</h3></div><span className="muted">{result.indicators.length} signals</span></div>
          {chartData.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 12 }}>
                  <CartesianGrid stroke="#24303e" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={142} tick={{ fill: "#a6b1c2", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#182431" }} contentStyle={{ background: "#111b27", border: "1px solid #293849", borderRadius: 10, color: "#e9f1fb" }} />
                  <Bar dataKey="points" fill="#6de5d8" radius={[0, 5, 5, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="empty-chart">No independent rule indicators matched.</div>}
          <div className="signal-note">Signals can overlap; context matters more than a single match.</div>
        </article>
      </div>

      {result.document && <article className="card document-note"><CheckCircle2 size={17} /> Text extracted from {result.document.filename} using {result.document.extractionMethod}. The file was processed in memory and not retained.</article>}

      <div className="result-grid lower-grid">
        <article className="card">
          <div className="card-kicker">INDEPENDENT INDICATORS</div>
          <h3>Evidence to review</h3>
          {result.indicators.length ? <div className="indicator-list">
            {result.indicators.map((item, index) => (
              <div className="indicator-row" key={`${item.id}-${index}`}>
                <span className={`severity-mark ${item.severity}`}><AlertTriangle size={15} /></span>
                <div><div className="indicator-title">{item.title}<span className="source-tag">{item.source}</span></div><p>“{item.evidence}”</p></div>
              </div>
            ))}
          </div> : <p className="muted">No configured phrase or domain rules were triggered. This does not establish legitimacy.</p>}
          {result.suspiciousPhrases.length > 0 && <div className="phrase-box"><div className="card-kicker">MATCHED PHRASES</div><div className="phrase-tags">{result.suspiciousPhrases.map((phrase) => <span key={phrase}>{phrase}</span>)}</div></div>}
        </article>

        <article className="card">
          <div className="card-kicker">MODEL EXPLANATION</div>
          <h3>Text features that influenced the model</h3>
          <p className="muted">These are weighted text signals from Logistic Regression, not proven reasons for a label.</p>
          {result.model.explanation.length ? <div className="term-list">{result.model.explanation.map((item) => <span key={item.term}>{item.term}<ArrowUpRight size={13} /></span>)}</div> : <p className="muted">No high-weight positive terms were identified.</p>}
          <div className="company-check">
            <div className="company-check-icon"><ShieldAlert size={17} /></div>
            <div><b>LinkedIn company presence</b><span>{result.companyVerification.status}</span><p>{result.companyVerification.evidence}</p></div>
            {result.companyVerification.linkedinUrl && <a href={result.companyVerification.linkedinUrl} target="_blank" rel="noreferrer" aria-label="Open LinkedIn profile"><ExternalLink size={15} /></a>}
          </div>
          <p className="verification-note">{result.domainConsistency.note}</p>
        </article>
      </div>

      {result.similarPostings.length > 0 && <article className="card similar-card">
        <div className="card-kicker">DATASET COMPARISON</div><h3>Similar FAKE-labeled examples</h3>
        <p className="muted">Similarity is text overlap against examples in your supplied dataset, not a fraud probability.</p>
        <div className="similar-list">{result.similarPostings.map((item, index) => <div className="similar-item" key={`${item.title}-${index}`}><div><b>{item.title}</b><span>{item.source}</span></div><strong>{item.similarity}%<small>similar</small></strong></div>)}</div>
      </article>}

      <article className="card recommendations-card">
        <div className="card-kicker">NEXT STEPS</div><h3>Practical safety checks</h3>
        <ul>{result.recommendations.map((item) => <li key={item}><CheckCircle2 size={16} />{item}</li>)}</ul>
      </article>
      <p className="limitations">{result.limitations.join(" ")}</p>
    </motion.section>
  );
}

