import { useEffect, useState } from "react";
import { Activity, BookOpenCheck, Database, Scale, ShieldAlert } from "lucide-react";
import { api, type Metrics } from "../services/api";

function percentage(value: number) { return `${(value * 100).toFixed(1)}%`; }

export default function Methodology() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.health().then((health) => setMetrics(health.metrics ?? null)).catch((caught: Error) => setError(caught.message));
  }, []);
  return (
    <div className="page wrap">
      <div className="page-heading"><div className="eyebrow">METHOD & LIMITATIONS</div><h1>Show the work.<br /><span>Explain the limits.</span></h1><p>HireShield combines a lightweight text classifier with separate indicators. Each source is identified so a score is not mistaken for proof.</p></div>
      <div className="method-grid">
        <article className="card method-card"><div className="feature-icon"><Database size={19} /></div><div className="card-kicker">DATASET</div><h3>Your supplied CSV</h3><p>Training uses <code>jobguard_ai_cleaned_dataset_800.csv</code> as provided. The target column is <code>label</code>, with FAKE treated as the positive class. No substitute data is added.</p>{metrics && <div className="dataset-summary"><b>{metrics.rows}</b> rows <span>·</span><b>{metrics.classDistribution.FAKE ?? 0}</b> FAKE <span>·</span><b>{metrics.classDistribution.GENUINE ?? 0}</b> GENUINE</div>}</article>
        <article className="card method-card"><div className="feature-icon"><Activity size={19} /></div><div className="card-kicker">MODEL</div><h3>TF-IDF + Logistic Regression</h3><p>Text normalization and TF-IDF bigrams are fit within a scikit-learn Pipeline using the training partition only. Class weighting is used to address imbalance.</p><p>The output score is uncalibrated. A 0.5 threshold selects the class, not a verified chance of fraud.</p></article>
        <article className="card method-card"><div className="feature-icon"><Scale size={19} /></div><div className="card-kicker">RISK INDEX</div><h3>Model plus independent rules</h3><p>Composite risk index = 65% raw model score + 35% capped rule score. Rules check fee requests, urgency, sensitive data, and recruiter/website domain mismatches.</p><p>This transparent screening index is not a probability; overlapping signals can occur.</p></article>
        <article className="card method-card"><div className="feature-icon"><BookOpenCheck size={19} /></div><div className="card-kicker">EXPLANATIONS</div><h3>Readable evidence</h3><p>Model terms are ranked by their positive linear contribution. Rule triggers show the matching text. Similarity compares against FAKE-labeled examples in the supplied dataset.</p><p>These are indicators, not proof of cause or fraud.</p></article>
      </div>
      <section className="card metrics-card">
        <div className="metrics-heading"><div><div className="eyebrow">HELD-OUT TEST RESULTS</div><h2>Real evaluation metrics</h2></div>{metrics && <span className="metrics-split">{metrics.trainRows} train · {metrics.testRows} test</span>}</div>
        {error && <div className="error-message"><ShieldAlert size={17} />{error}</div>}
        {metrics ? <>
          <div className="metrics-grid">{[["Accuracy", metrics.accuracy], ["Precision · FAKE", metrics.precisionFake], ["Recall · FAKE", metrics.recallFake], ["F1 · FAKE", metrics.f1Fake], ["ROC-AUC", metrics.rocAuc], ["PR-AUC", metrics.prAuc]].map(([label, value]) => <div className="metric-item" key={label as string}><span>{label}</span><b>{percentage(value as number)}</b></div>)}</div>
          <div className="matrix-wrap"><div><b>Confusion matrix</b><p>Rows: actual · columns: predicted</p></div><table><thead><tr><th></th><th>GENUINE</th><th>FAKE</th></tr></thead><tbody>{metrics.confusionMatrix.values.map((row, i) => <tr key={metrics.confusionMatrix.labels[i]}><th>{metrics.confusionMatrix.labels[i]}</th>{row.map((count, j) => <td key={j}>{count}</td>)}</tr>)}</tbody></table></div>
          <p className="metrics-footnote">Positive class: FAKE. Split: {metrics.splitStrategy}; exact duplicate rows: {metrics.exactDuplicateRows}; near-duplicate pairs (90% token-set overlap): {metrics.nearDuplicatePairsAt90Percent}. Results come from one seeded holdout and are not an independent benchmark. Probability scores are uncalibrated.</p>
        </> : !error && <p className="muted">Loading evaluation results…</p>}
      </section>
      <section className="card limitations-card"><div className="card-kicker">IMPORTANT LIMITATIONS</div><ul><li>This model is trained on one 800-row dataset; representativeness and labeling quality are not independently validated.</li><li>False negatives remain possible. A low-risk assessment does not establish that a posting is safe.</li><li>Company names, URLs, and LinkedIn presence are not checked against external services.</li><li>Human review and independently sourced employer contact details remain essential.</li></ul></section>
    </div>
  );
}

