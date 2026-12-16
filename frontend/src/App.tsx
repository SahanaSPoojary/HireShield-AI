import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Shell from "./components/Shell";

const Analyze = lazy(() => import("./pages/Analyze"));
const Company = lazy(() => import("./pages/Company"));
const History = lazy(() => import("./pages/History"));
const Landing = lazy(() => import("./pages/Landing"));
const Methodology = lazy(() => import("./pages/Methodology"));

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Suspense fallback={<div className="page wrap muted">Loading HireShield…</div>}><Landing /></Suspense>} />
        <Route path="/analyze" element={<Suspense fallback={<div className="page wrap muted">Loading analysis tools…</div>}><Analyze /></Suspense>} />
        <Route path="/company" element={<Suspense fallback={<div className="page wrap muted">Loading company checks…</div>}><Company /></Suspense>} />
        <Route path="/history" element={<Suspense fallback={<div className="page wrap muted">Loading saved records…</div>}><History /></Suspense>} />
        <Route path="/methodology" element={<Suspense fallback={<div className="page wrap muted">Loading methodology…</div>}><Methodology /></Suspense>} />
        <Route path="*" element={<Suspense fallback={<div className="page wrap muted">Loading HireShield…</div>}><Landing /></Suspense>} />
      </Route>
    </Routes>
  );
}

