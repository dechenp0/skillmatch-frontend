"use client";

import { useEffect, useRef, useState } from "react";
import { FileUp, Plus, Trash2, Upload, X } from "lucide-react";
import { confirmProfile, getProfile, saveProfile, uploadCV } from "@/services/cv";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same limit as the backend

const emptyEducation = () => ({ level: "bachelor", degree: "", institution: "", year: "" });
const emptyExperience = () => ({
  kind: "project",
  title: "",
  organization: "",
  start_date: "",
  end_date: "",
  duration_months: "",
});

export default function ProfilePage() {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Profile data the user can review/edit.
  const [cv, setCv] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const [skills, setSkills] = useState([]); // [{name}]
  const [skillInput, setSkillInput] = useState("");
  const [education, setEducation] = useState([]);
  const [experiences, setExperiences] = useState([]);

  const applyProfile = (data) => {
    setCv(data.cv || null);
    setExtractedText(data.cv?.extracted_text || "");
    setSkills((data.skills || []).map((s) => ({ name: s.name })));
    setEducation(
      (data.education || []).map((e) => ({
        level: e.level || "other",
        degree: e.degree || "",
        institution: e.institution || "",
        year: e.year || "",
      }))
    );
    setExperiences(
      (data.experiences || []).map((x) => ({
        kind: x.kind || "project",
        title: x.title || "",
        organization: x.organization || "",
        start_date: x.start_date || "",
        end_date: x.end_date || "",
        duration_months: x.duration_months ?? "",
      }))
    );
  };

  // Load the saved profile when the page opens.
  useEffect(() => {
    (async () => {
      try {
        const data = await getProfile();
        applyProfile(data);
      } catch (err) {
        setError(err.data?.detail || "Could not load your profile.");
      } finally {
        setPageLoading(false);
      }
    })();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError("");
    setMessage("");
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setSelectedFile(null);
      setError("Only PDF files are allowed. Please choose a .pdf file.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setSelectedFile(null);
      setError("This file is too large. The maximum size is 5 MB.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a PDF file first.");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const data = await uploadCV(selectedFile);
      // After upload, load the full profile (skills/education/experience were parsed and saved).
      const profile = await getProfile();
      // Keep extracted text from upload response in case profile cv differs in shape.
      applyProfile(profile);
      if (data.extracted_text) setExtractedText(data.extracted_text);
      setMessage("CV uploaded and text extracted. Review your profile below, then confirm it.");
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      const msg = err.data?.detail || err.data?.file?.[0] || "Something went wrong while uploading. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // --- Skills editing ---
  const addSkill = () => {
    const name = skillInput.trim();
    if (!name) return;
    const exists = skills.some((s) => s.name.toLowerCase() === name.toLowerCase());
    if (!exists) setSkills([...skills, { name }]);
    setSkillInput("");
  };

  const removeSkill = (name) => {
    setSkills(skills.filter((s) => s.name !== name));
  };

  // --- Education editing ---
  const updateEducation = (index, field, value) => {
    const next = [...education];
    next[index] = { ...next[index], [field]: value };
    setEducation(next);
  };
  const removeEducation = (index) => setEducation(education.filter((_, i) => i !== index));

  // --- Experience editing ---
  const updateExperience = (index, field, value) => {
    const next = [...experiences];
    next[index] = { ...next[index], [field]: value };
    // Projects must not count as employment time.
    if (field === "kind" && value === "project") next[index].duration_months = "";
    setExperiences(next);
  };
  const removeExperience = (index) => setExperiences(experiences.filter((_, i) => i !== index));

  const buildPayload = () => ({
    skills: skills.map((s) => ({ name: s.name })),
    education: education.map((e) => ({
      level: e.level,
      degree: e.degree,
      institution: e.institution,
      year: e.year,
    })),
    experiences: experiences.map((x) => ({
      kind: x.kind,
      title: x.title,
      organization: x.organization,
      start_date: x.start_date,
      end_date: x.end_date,
      duration_months: x.kind === "project" || x.duration_months === "" ? null : Number(x.duration_months),
    })),
  });

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await saveProfile(buildPayload());
      applyProfile(data);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err.data?.detail || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    setError("");
    setMessage("");
    try {
      const data = await confirmProfile(buildPayload());
      applyProfile(data);
      setMessage("Profile confirmed. This information will be used for matching.");
    } catch (err) {
      setError(err.data?.detail || "Could not confirm your profile.");
    } finally {
      setConfirming(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <p className="text-body-md text-on-surface-variant">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <h1 className="text-headline-md">CV Extraction</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          Upload a text-based PDF CV, review what we found, then confirm your profile. Confirmed data appears on your Profile page.
        </p>
      </div>

      <section className="rounded-2xl bg-surface-container-lowest p-6 shadow-sm md:p-8">
        <h2 className="text-headline-sm">Upload your CV</h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">PDF only, up to 5 MB. Scanned/image PDFs cannot be read.</p>

        <div className="mt-6 flex flex-col gap-4">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-outline-variant bg-surface-container-low px-6 py-10 text-center transition-colors hover:bg-surface-container">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed/60 text-primary">
              <FileUp size={24} />
            </span>
            <div>
              <p className="text-title-md text-on-surface">Choose a PDF file</p>
              <p className="mt-1 text-body-sm text-on-surface-variant">{selectedFile ? selectedFile.name : "No file selected yet"}</p>
            </div>
            <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" onChange={handleFileChange} className="hidden" />
          </label>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleUpload}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-label-md text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Upload size={18} />
              {loading ? "Uploading..." : "Upload CV"}
            </button>
            {selectedFile && !loading && <span className="text-body-sm text-on-surface-variant">{(selectedFile.size / 1024).toFixed(0)} KB</span>}
          </div>

          {loading && <p className="text-body-sm text-primary">Reading your CV, please wait...</p>}
        </div>
      </section>

      {error && <div className="rounded-xl bg-error-container px-4 py-3 text-body-sm text-error">{error}</div>}
      {message && <div className="rounded-xl bg-secondary-container px-4 py-3 text-body-sm text-on-secondary-fixed-variant">{message}</div>}

      <section className="rounded-2xl bg-surface-container-lowest p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-sm">Review extracted profile</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Check the details below. You can remove or add skills and edit education/experience.
            </p>
          </div>
          {cv && (
            <span className="rounded-full bg-secondary-container px-3 py-1 text-label-sm text-on-secondary-fixed-variant">
              CV status: {cv.status}
            </span>
          )}
        </div>

        {/* Skills */}
        <div className="mt-6">
          <h3 className="text-title-md text-on-surface">Skills</h3>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {skills.length === 0 ? "No skills found in your profile." : "These skills were found in your profile. You can remove or add more."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span key={skill.name} className="inline-flex items-center gap-1 rounded-full bg-primary-fixed/60 px-3 py-1 text-label-md text-on-primary-fixed-variant">
                {skill.name}
                <button type="button" onClick={() => removeSkill(skill.name)} aria-label={`Remove ${skill.name}`} className="rounded-full p-0.5 hover:bg-primary/10">
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
              placeholder="Add a skill (e.g. Docker)"
              className="w-full max-w-xs rounded-xl border border-outline-variant bg-surface px-3 py-2 text-body-sm text-on-surface"
            />
            <button type="button" onClick={addSkill} className="inline-flex items-center gap-1 rounded-xl bg-surface-container-high px-4 py-2 text-label-md text-on-surface hover:bg-surface-container-highest">
              <Plus size={16} /> Add skill
            </button>
          </div>
        </div>

        {/* Education */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-title-md text-on-surface">Education</h3>
              <p className="mt-1 text-body-sm text-on-surface-variant">Edit or add your education details.</p>
            </div>
            <button type="button" onClick={() => setEducation([...education, emptyEducation()])} className="inline-flex items-center gap-1 rounded-xl bg-surface-container-high px-3 py-2 text-label-md text-on-surface hover:bg-surface-container-highest">
              <Plus size={16} /> Add
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {education.length === 0 && <p className="text-body-sm text-on-surface-variant">No education found in your profile.</p>}
            {education.map((edu, i) => (
              <div key={i} className="rounded-xl bg-surface-container-low p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-label-md text-on-surface">
                    Level
                    <select value={edu.level} onChange={(e) => updateEducation(i, "level", e.target.value)} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm">
                      <option value="plus2">Plus Two (+2)</option>
                      <option value="diploma">Diploma</option>
                      <option value="bachelor">Bachelor</option>
                      <option value="master">Master</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface">
                    Year
                    <input value={edu.year} onChange={(e) => updateEducation(i, "year", e.target.value)} placeholder="e.g. 2021-2025" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface sm:col-span-2">
                    Degree / Program
                    <input value={edu.degree} onChange={(e) => updateEducation(i, "degree", e.target.value)} placeholder="e.g. BSc CS" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface sm:col-span-2">
                    Institution
                    <input value={edu.institution} onChange={(e) => updateEducation(i, "institution", e.target.value)} placeholder="e.g. Tribhuvan University" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                </div>
                <button type="button" onClick={() => removeEducation(i)} className="mt-3 inline-flex items-center gap-1 text-body-sm text-error hover:underline">
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Experience */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-title-md text-on-surface">Experience</h3>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                Projects, internships, and jobs are kept separate. Only internships and jobs count as work experience.
              </p>
            </div>
            <button type="button" onClick={() => setExperiences([...experiences, emptyExperience()])} className="inline-flex items-center gap-1 rounded-xl bg-surface-container-high px-3 py-2 text-label-md text-on-surface hover:bg-surface-container-highest">
              <Plus size={16} /> Add
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {experiences.length === 0 && <p className="text-body-sm text-on-surface-variant">No experience found in your profile.</p>}
            {experiences.map((exp, i) => (
              <div key={i} className="rounded-xl bg-surface-container-low p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-label-md text-on-surface">
                    Type
                    <select value={exp.kind} onChange={(e) => updateExperience(i, "kind", e.target.value)} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm">
                      <option value="project">Project</option>
                      <option value="internship">Internship</option>
                      <option value="job">Job</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface">
                    Title
                    <input value={exp.title} onChange={(e) => updateExperience(i, "title", e.target.value)} placeholder="Title / role" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface sm:col-span-2">
                    Organization
                    <input value={exp.organization} onChange={(e) => updateExperience(i, "organization", e.target.value)} placeholder="Company / organization (optional)" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface">
                    Start date
                    <input value={exp.start_date} onChange={(e) => updateExperience(i, "start_date", e.target.value)} placeholder="e.g. Jan 2024" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md text-on-surface">
                    End date
                    <input value={exp.end_date} onChange={(e) => updateExperience(i, "end_date", e.target.value)} placeholder="e.g. Mar 2024 / Present" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                  </label>
                  {exp.kind !== "project" && (
                    <label className="flex flex-col gap-1 text-label-md text-on-surface">
                      Duration (months)
                      <input type="number" min="0" value={exp.duration_months} onChange={(e) => updateExperience(i, "duration_months", e.target.value)} placeholder="e.g. 3" className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm" />
                    </label>
                  )}
                </div>
                {exp.kind === "project" && (
                  <p className="mt-2 text-body-sm text-on-surface-variant">Projects are not counted as employment time.</p>
                )}
                <button type="button" onClick={() => removeExperience(i)} className="mt-3 inline-flex items-center gap-1 text-body-sm text-error hover:underline">
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={handleSave} disabled={saving || confirming} className="rounded-xl bg-surface-container-high px-5 py-2.5 text-label-md text-on-surface hover:bg-surface-container-highest disabled:opacity-60">
            {saving ? "Saving..." : "Save changes"}
          </button>
          <button type="button" onClick={handleConfirm} disabled={saving || confirming} className="rounded-xl bg-primary px-5 py-2.5 text-label-md text-on-primary hover:bg-primary-container disabled:opacity-60">
            {confirming ? "Confirming..." : "Confirm profile"}
          </button>
        </div>
        <p className="mt-3 text-body-sm text-on-surface-variant">
          Confirm when the details look right. Later matching will use only confirmed profile data.
        </p>
      </section>

      {extractedText && (
        <section className="rounded-2xl bg-surface-container-lowest p-6 shadow-sm md:p-8">
          <h2 className="text-headline-sm">Extracted CV text</h2>
          <p className="mt-1 text-body-sm text-on-surface-variant">Text read from your PDF (for reference).</p>
          <pre className="mt-4 max-h-[360px] overflow-auto whitespace-pre-wrap rounded-xl bg-surface-container-low p-4 text-body-sm text-on-surface">
            {extractedText}
          </pre>
        </section>
      )}
    </div>
  );
}

