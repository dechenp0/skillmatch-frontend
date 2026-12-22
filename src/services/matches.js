import { apiFetch } from "./api";

export const runMatch = (career_interest) =>
  apiFetch("/api/jobs/match/", { method: "POST", body: { career_interest } });

export const getLatestMatch = () => apiFetch("/api/jobs/match/latest/");

export const getMatchHistory = () => apiFetch("/api/jobs/match/history/");

export const getMatchRun = (id) => apiFetch(`/api/jobs/match/history/${id}/`);

export const deleteMatchRun = (id) =>
  apiFetch(`/api/jobs/match/history/${id}/`, { method: "DELETE" });
