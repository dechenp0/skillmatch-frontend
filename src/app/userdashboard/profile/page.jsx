"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@/components/dashboardcomponents/UserContext";
import { getProfile } from "@/services/cv";
import {
  changePassword,
  getCurrentUser,
  requestEmailChange,
  updateAccount,
  uploadProfilePhoto,
  verifyEmailChange,
} from "@/services/auth";

export default function ProfilePage() {
  const currentUser = useUser();
  const [user, setUser] = useState(currentUser);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [name, setName] = useState(currentUser?.name || "");
  const [savingName, setSavingName] = useState(false);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoSaving, setPhotoSaving] = useState(false);

  const [pw, setPw] = useState({ old_password: "", new_password: "" });
  const [pwSaving, setPwSaving] = useState(false);

  const [newEmail, setNewEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailStep, setEmailStep] = useState("idle"); // idle | code
  const [emailSaving, setEmailSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [p, me] = await Promise.all([getProfile(), getCurrentUser()]);
        setProfile(p);
        setUser(me);
        setName(me.name || "");
      } catch (e) {
        setErr(e.data?.detail || "Could not load profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const flash = (m, e = "") => { setMsg(m); setErr(e); };

  const saveName = async () => {
    setSavingName(true); flash("");
    try { const me = await updateAccount({ name }); setUser(me); flash("Name updated."); }
    catch (e) { flash("", e.data?.detail || "Could not update name."); }
    finally { setSavingName(false); }
  };

  const savePhoto = async () => {
    if (!photoFile) return;
    setPhotoSaving(true); flash("");
    try { const me = await uploadProfilePhoto(photoFile); setUser(me); setPhotoFile(null); flash("Profile photo updated."); }
    catch (e) { flash("", e.data?.detail || "Could not upload photo."); }
    finally { setPhotoSaving(false); }
  };

  const savePassword = async () => {
    setPwSaving(true); flash("");
    try { await changePassword(pw); setPw({ old_password: "", new_password: "" }); flash("Password updated."); }
    catch (e) { flash("", e.data?.detail || e.data?.new_password?.[0] || "Could not update password."); }
    finally { setPwSaving(false); }
  };

  const requestEmail = async () => {
    setEmailSaving(true); flash("");
    try { await requestEmailChange({ new_email: newEmail }); setEmailStep("code"); flash("OTP sent to the new email address."); }
    catch (e) { flash("", e.data?.detail || e.data?.new_email?.[0] || "Could not send OTP."); }
    finally { setEmailSaving(false); }
  };

  const confirmEmail = async () => {
    setEmailSaving(true); flash("");
    try { const me = await verifyEmailChange({ new_email: newEmail, code: emailCode }); setUser(me); setEmailStep("idle"); setNewEmail(""); setEmailCode(""); flash("Email updated."); }
    catch (e) { flash("", e.data?.detail || "Could not verify email."); }
    finally { setEmailSaving(false); }
  };

  if (loading) return <div className="mx-auto max-w-5xl"><p className="text-body-md text-on-surface-variant">Loading profile...</p></div>;

  const cv = profile?.cv;
  const skills = profile?.skills || [];
  const education = profile?.education || [];
  const experiences = profile?.experiences || [];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <h1 className="text-headline-md">My Profile</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Your saved profile details and account settings.</p>
      </div>

      {err && <div className="rounded-xl bg-error-container px-4 py-3 text-body-sm text-error">{err}</div>}
      {msg && <div className="rounded-xl bg-secondary-container px-4 py-3 text-body-sm text-on-secondary-fixed-variant">{msg}</div>}

      <section className="rounded-2xl bg-surface-container-lowest p-6 shadow-sm md:p-8">
        <h2 className="text-headline-sm">Account</h2>
        <div className="mt-4 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            {user?.photo ? <img src={user.photo} alt={user.name} className="h-16 w-16 rounded-full object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white text-title-md">{(user?.name || "U").slice(0,1).toUpperCase()}</div>}
            <div className="flex flex-col gap-2">
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className="text-body-sm" />
              <button type="button" onClick={savePhoto} disabled={!photoFile || photoSaving} className="w-fit rounded-xl bg-surface-container-high px-4 py-2 text-label-md text-on-surface disabled:opacity-60">{photoSaving ? "Uploading..." : "Upload photo"}</button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-label-md text-on-surface">Full name
              <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
            </label>
            <div className="flex items-end">
              <button type="button" onClick={saveName} disabled={savingName} className="rounded-xl bg-surface-container-high px-4 py-2 text-label-md text-on-surface disabled:opacity-60">{savingName ? "Saving..." : "Save name"}</button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-label-md text-on-surface">Email (current)
              <input value={user?.email || ""} disabled className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm text-on-surface-variant" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-label-md text-on-surface">New email
              <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="new@example.com" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
            </label>
            <div className="flex items-end gap-2">
              <button type="button" onClick={requestEmail} disabled={emailSaving || !newEmail} className="rounded-xl bg-surface-container-high px-4 py-2 text-label-md text-on-surface disabled:opacity-60">{emailSaving ? "Sending..." : "Send OTP"}</button>
            </div>
          </div>
          {emailStep === "code" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-label-md text-on-surface">Email OTP code
                <input value={emailCode} onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ""))} maxLength={6} placeholder="6-digit code" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
              </label>
              <div className="flex items-end">
                <button type="button" onClick={confirmEmail} disabled={emailSaving || emailCode.length !== 6} className="rounded-xl bg-primary px-4 py-2 text-label-md text-on-primary disabled:opacity-60">{emailSaving ? "Verifying..." : "Verify & update email"}</button>
              </div>
            </div>
          )}

          <div className="border-t border-outline-variant/40 pt-4">
            <h3 className="text-title-md text-on-surface">Change password</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-label-md text-on-surface">Current password
                <input type="password" value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
              </label>
              <label className="flex flex-col gap-1 text-label-md text-on-surface">New password
                <input type="password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
              </label>
            </div>
            <button type="button" onClick={savePassword} disabled={pwSaving || !pw.old_password || !pw.new_password} className="mt-3 rounded-xl bg-surface-container-high px-4 py-2 text-label-md text-on-surface disabled:opacity-60">{pwSaving ? "Updating..." : "Update password"}</button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-surface-container-lowest p-6 shadow-sm md:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-sm">Saved profile</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">This is the profile data used for matching. Edit it from CV Extraction.</p>
          </div>
          <Link href="/userdashboard/cv" className="rounded-xl bg-primary px-4 py-2 text-label-md text-on-primary">Go to CV Extraction</Link>
        </div>
        <div className="mt-4 text-body-sm text-on-surface-variant">
          <p>CV status: <span className="text-on-surface">{cv?.status || "No CV uploaded"}</span></p>
          {cv?.original_name && <p>Latest CV: <span className="text-on-surface">{cv.original_name}</span></p>}
        </div>

        <div className="mt-6">
          <h3 className="text-title-md text-on-surface">Skills</h3>
          {skills.length === 0 ? <p className="mt-2 text-body-sm text-on-surface-variant">No skills found in your profile.</p> : (
            <div className="mt-3 flex flex-wrap gap-2">{skills.map((s) => <span key={s.id} className="rounded-full bg-primary-fixed/60 px-3 py-1 text-label-md text-on-primary-fixed-variant">{s.name}</span>)}</div>
          )}
        </div>

        <div className="mt-6">
          <h3 className="text-title-md text-on-surface">Education</h3>
          {education.length === 0 ? <p className="mt-2 text-body-sm text-on-surface-variant">No education found in your profile.</p> : (
            <div className="mt-3 flex flex-col gap-3">{education.map((e) => (
              <div key={e.id} className="rounded-xl bg-surface-container-low p-4">
                <p className="text-label-md text-primary">{e.level_display}</p>
                <p className="text-body-md text-on-surface">{e.degree || "Degree not found"}</p>
                <p className="text-body-sm text-on-surface-variant">{[e.institution, e.year].filter(Boolean).join(" • ") || "Details not found"}</p>
              </div>
            ))}</div>
          )}
        </div>

        <div className="mt-6">
          <h3 className="text-title-md text-on-surface">Experience</h3>
          {experiences.length === 0 ? <p className="mt-2 text-body-sm text-on-surface-variant">No experience found in your profile.</p> : (
            <div className="mt-3 flex flex-col gap-3">{experiences.map((x) => (
              <div key={x.id} className="rounded-xl bg-surface-container-low p-4">
                <div className="flex flex-wrap items-center gap-2"><p className="text-body-md text-on-surface">{x.title || "Untitled"}</p><span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-label-sm text-on-secondary-fixed-variant">{x.kind_display}</span></div>
                <p className="text-body-sm text-on-surface-variant">{[x.organization, [x.start_date, x.end_date].filter(Boolean).join(" - ")].filter(Boolean).join(" • ") || "Details not found"}</p>
                <p className="mt-1 text-body-sm text-on-surface-variant">{x.kind === "project" ? "Project (not counted as employment time)." : x.duration_months != null ? `Duration: ${x.duration_months} month(s)` : "Duration not found"}</p>
              </div>
            ))}</div>
          )}
        </div>
      </section>
    </div>
  );
}

