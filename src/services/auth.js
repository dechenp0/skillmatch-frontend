import { apiFetch } from "./api";

export const registerUser = ({ name, email, password }) =>
  apiFetch("/api/auth/register/", { method: "POST", body: { name, email, password } });

export const verifyOtp = ({ email, code }) =>
  apiFetch("/api/auth/verify-otp/", { method: "POST", body: { email, code } });

export const resendOtp = ({ email, purpose = "register" }) =>
  apiFetch("/api/auth/resend-otp/", { method: "POST", body: { email, purpose } });

export const loginUser = ({ email, password, remember }) =>
  apiFetch("/api/auth/login/", { method: "POST", body: { email, password, remember } });

export const logoutUser = () => apiFetch("/api/auth/logout/", { method: "POST" });

export const getCurrentUser = () => apiFetch("/api/auth/me/");

export const updateAccount = ({ name }) =>
  apiFetch("/api/auth/me/", { method: "PATCH", body: { name } });

export const changePassword = ({ old_password, new_password }) =>
  apiFetch("/api/auth/change-password/", { method: "POST", body: { old_password, new_password } });

export const requestEmailChange = ({ new_email }) =>
  apiFetch("/api/auth/email-change/request/", { method: "POST", body: { new_email } });

export const verifyEmailChange = ({ new_email, code }) =>
  apiFetch("/api/auth/email-change/verify/", { method: "POST", body: { new_email, code } });

export const uploadProfilePhoto = (file) => {
  const form = new FormData();
  form.append("photo", file);
  return apiFetch("/api/auth/photo/", { method: "POST", body: form });
};
