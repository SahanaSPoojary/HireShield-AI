import { useEffect, useState } from "react";
import { ArrowUpRight, Clock3, LoaderCircle, Trash2 } from "lucide-react";
import ResultView from "../components/ResultView";
import { api, type AnalysisResult, type HistoryItem } from "../services/api";

export default function History() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [selected, setSelected] = useState<AnalysisResult | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const refresh = async () => {
    try { setItems(await api.history()); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not load history."); }
  };
  useEffect(() => { void refresh(); }, []);
  const open = async (id: number) => {
    setLoadingId(id);
    try { setSelected(await api.historyDetail(id)); setSelectedId(id); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not open this record."); }
    finally { setLoadingId(null); }
  };
  const remove = async (id: number) => {
    try {
      await api.deleteHistory(id);
      setItems((current) => current.filter((item) => item.id !== id));
      if (selectedId === id) { setSelected(null); setSelectedId(null); }
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete the record."); }
  };
  return (
    <div className="page wrap">
      <div className="page-heading"><div className="eyebrow">YOUR LOCAL RECORDS</div><h1>Keep track.<br /><span>On your terms.</span></h1><p>Only analyses you explicitly chose to save appear here. Records remain in this app's local SQLite database until deleted.</p></div>
      {error && <p className="error-message">{error}</p>}
      {!items.length ? <div className="card empty-state"><Clock3 size={28} /><h2>No saved assessments</h2><p>When you analyze a job, opt in to keep its results here.</p></div> : <div className="card history-table">
        <div className="history-head"><span>ROLE / COMPANY</span><span>ASSESSED</span><span>MODEL</span><span>RISK INDEX</span><span /></div>
        {items.map((item) => <div className="history-row" key={item.id}>
          <div><b>{item.jobTitle || "Untitled role"}</b><small>{item.companyName || "Company not specified"}</small></div>
          <span className="history-date">{new Date(item.createdAt).toLocaleDateString()}</span>
          <span className={`table-prediction ${item.prediction === "FAKE" ? "danger-text" : "safe-text"}`}>{item.prediction}</span>
          <span className="history-score">{item.riskScore}<small>/100</small></span>
          <div className="history-actions"><button title="Open assessment" onClick={() => void open(item.id)}>{loadingId === item.id ? <LoaderCircle className="spin" size={15} /> : <ArrowUpRight size={16} />}</button><button title="Delete assessment" onClick={() => void remove(item.id)}><Trash2 size={15} /></button></div>
        </div>)}
      </div>}
      {selected && <><div className="history-detail-heading"><h2>Saved assessment</h2><button onClick={() => { setSelected(null); setSelectedId(null); }}>Close details</button></div><ResultView result={selected} /></>}
    </div>
  );
}

