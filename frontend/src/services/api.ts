const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:5000/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error ?? `Request failed (${response.status})`);
  }
  return data as T;
}

export type AnalysisResult = {
  companyName: string;
  jobTitle: string;
  prediction: "FAKE" | "GENUINE";
  riskScore: number;
  riskCategory: string;
  scoreBreakdown: { modelScore: number; ruleScore: number; formula: string };
  model: {
    fraudScore: number;
    probabilityCalibrated: false;
    explanation: { term: string; direction: string }[];
  };
  indicators: {
    id: string;
    title: string;
    severity: string;
    evidence: string;
    source: string;
    points: number;
  }[];
  suspiciousPhrases: string[];
  companyVerification: {
    status: string;
    linkedinUrl: string | null;
    verificationBadge: string;
    evidence: string;
    limitations: string[];
  };
  domainConsistency: { note: string; domainsMatch: boolean | null };
  similarPostings: {
    title: string;
    company: string;
    similarity: number;
    source: string;
  }[];
  recommendations: string[];
  limitations: string[];
  historyId?: number;
  document?: {
    filename: string;
    extractionMethod: string;
    extractedTextPreview: string;
    stored: boolean;
  };
};

export type Metrics = {
  rows: number;
  trainRows: number;
  testRows: number;
  accuracy: number;
  precisionFake: number;
  recallFake: number;
  f1Fake: number;
  rocAuc: number;
  prAuc: number;
  classDistribution: Record<string, number>;
  exactDuplicateRows: number;
  nearDuplicatePairsAt90Percent: number;
  splitStrategy: string;
  probabilitiesCalibrated: boolean;
  confusionMatrix: { labels: string[]; values: number[][] };
};

export type HistoryItem = {
  id: number;
  createdAt: string;
  companyName: string;
  jobTitle: string;
  prediction: string;
  riskScore: number;
};

export const api = {
  analyze: (body: Record<string, unknown>) =>
    request<AnalysisResult>("/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  analyzeOfferLetter: (form: FormData) =>
    request<AnalysisResult>("/offer-letter/analyze", { method: "POST", body: form }),
  verifyCompany: (body: Record<string, string>) =>
    request<Record<string, unknown>>("/company/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  health: () => request<{ status: string; metrics?: Metrics; error?: string }>("/health"),
  history: () => request<HistoryItem[]>("/history"),
  historyDetail: (id: number) => request<AnalysisResult>(`/history/${id}`),
  deleteHistory: (id: number) =>
    request<{ deleted: boolean }>(`/history/${id}`, { method: "DELETE" }),
};

