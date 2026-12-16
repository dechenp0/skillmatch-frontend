import { apiFetch } from "./api";

// Upload a CV file. We send FormData (not JSON) because this includes a file.
export const uploadCV = (file) => {
  const form = new FormData();
  form.append("file", file);
  return apiFetch("/api/cv/upload/", { method: "POST", body: form });
};

// Load the logged-in user's profile (CV + skills + education + experience).
export const getProfile = () => apiFetch("/api/profile/");

// Save edited profile data.
export const saveProfile = (profile) =>
  apiFetch("/api/profile/", { method: "PUT", body: profile });

// Save and mark the profile as confirmed (used for matching later).
export const confirmProfile = (profile) =>
  apiFetch("/api/profile/confirm/", { method: "POST", body: profile });
