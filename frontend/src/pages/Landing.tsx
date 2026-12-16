import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, BadgeCheck, FileSearch, Fingerprint, ScanSearch, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import ShieldScene from "../components/ShieldScene";

const features = [
  { icon: ScanSearch, title: "Signals, not snap judgments", text: "A classifier trained on the supplied 800-row dataset works alongside explainable checks for fees, pressure, sensitive data, and domain mismatches." },
  { icon: BadgeCheck, title: "Company context, honestly", text: "Validate a user-provided LinkedIn company URL and compare domains. No scraping and no claim of external verification." },
  { icon: FileSearch, title: "Offer letter review", text: "Extract selectable PDF text and scan for risk patterns. Image OCR is shown as optional and requires local Tesseract." },
];

export default function Landing() {
  return (
    <div>
      <section className="hero wrap">
        <div className="hero-copy">
          <motion.div className="eyebrow" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><span className="status-dot" /> TRUST YOUR NEXT MOVE</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            Before you apply,<br /><span>know what to look for.</span>
          </motion.h1>
          <motion.p className="hero-lede" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.18 }}>
            HireShield helps you review job postings with dataset-trained ML, transparent risk signals, and practical verification steps.
          </motion.p>
          <motion.div className="hero-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.28 }}>
            <Link to="/analyze" className="button button-primary">Analyze a job <ArrowRight size={17} /></Link>
            <a className="text-link" href="#how-it-works">See how it works <ArrowDown size={15} /></a>
          </motion.div>
          <div className="hero-proof"><span><ShieldCheck size={16} /> Transparent signals</span><span><Fingerprint size={16} /> Private by default</span></div>
        </div>
        <div className="hero-visual"><div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" /><ShieldScene /><div className="floating-label label-top"><span className="mini-pulse" /> Screening active</div><div className="floating-label label-bottom"><span>MODEL + CONTEXT</span><b>Signals explained</b></div></div>
        <div className="hero-index"><span>01 — 03</span><i /></div>
      </section>

      <section className="trust-strip"><div className="wrap trust-inner"><span>BUILT FOR CAREFUL JOB SEEKERS</span><b>Machine learning</b><b>Explainable indicators</b><b>Human verification</b><b>Privacy-aware history</b></div></section>

      <section className="section wrap" id="how-it-works">
        <div className="section-intro"><div className="eyebrow">HOW HIRESHIELD WORKS</div><h2>More context.<br /><span>Less guesswork.</span></h2><p>One result brings separate sources of evidence together, without confusing a model score with a verified fact.</p></div>
        <div className="workflow">
          {[["01", "Share the details", "Paste a job description or review a text-based PDF offer letter. Saving to history is opt-in."], ["02", "Review the signals", "See the model label, independent indicators, recruiter-domain checks, and similar dataset examples."], ["03", "Verify independently", "Use the recommendations to confirm the employer and recruiter through official channels."]].map(([n, title, text]) => <div className="workflow-item" key={n}><span>{n}</span><div><h3>{title}</h3><p>{text}</p></div></div>)}
        </div>
      </section>

      <section className="feature-section"><div className="wrap"><div className="section-intro compact"><div className="eyebrow">A PRACTICAL TOOLKIT</div><h2>Clear signals, <span>responsible checks.</span></h2></div><div className="feature-grid">{features.map(({ icon: Icon, title, text }) => <article className="feature-card" key={title}><div className="feature-icon"><Icon size={20} /></div><h3>{title}</h3><p>{text}</p><Link to="/methodology">Explore methodology <ArrowRight size={14} /></Link></article>)}</div></div></section>

      <section className="cta-section wrap"><div><div className="eyebrow">MAKE YOUR NEXT STEP AN INFORMED ONE</div><h2>A careful check can<br /><span>make a difference.</span></h2><p>Start with the posting. Keep your judgment in the loop.</p></div><Link to="/analyze" className="button button-primary">Analyze a job <ArrowRight size={17} /></Link></section>
    </div>
  );
}

