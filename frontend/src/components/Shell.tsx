import { Link, NavLink, Outlet } from "react-router-dom";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

const links = [
  { to: "/analyze", label: "Analyze" },
  { to: "/company", label: "Company check" },
  { to: "/history", label: "History" },
  { to: "/methodology", label: "Methodology" },
];

export default function Shell() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/" aria-label="HireShield home">
          <span className="brand-icon"><ShieldCheck size={21} /></span>
          <span>hire<span className="brand-accent">shield</span><small>AI</small></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <Link className="topbar-cta" to="/analyze">Check a job <ArrowUpRight size={15} /></Link>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <Link className="brand footer-brand" to="/"><span className="brand-icon"><ShieldCheck size={19} /></span><span>hireshield<small>AI</small></span></Link>
        <p>Evidence-led screening. Always verify independently.</p>
        <span className="footer-note">A screening aid, not a fraud verdict.</span>
      </footer>
    </div>
  );
}

