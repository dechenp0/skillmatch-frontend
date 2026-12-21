import { apiFetch } from "./api";

export const runMatch = (career_interest) =>
  apiFetch("/api/jobs/match/", { method: "POST", body: { career_interest } });

export const getLatestMatch = () => apiFetch("/api/jobs/match/latest/");
