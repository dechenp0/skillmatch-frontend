"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clock3,
  GraduationCap,
  LoaderCircle,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { getLatestMatch, runMatch } from "@/services/matches";

const CAREER_INTERESTS = [
  "Data Science",
  "Data Engineering",
  "Data Analytics and BI",
  "AI and Machine Learning",
  "QA / Testing",
  "Frontend",
  "Backend",
  "DevOps and Cloud",
  "Full Stack",
  "Software Development",
  "Mobile",
  "Web Development",
  "Cybersecurity",
  "ERP and CRM",
  "Database Administration",
  "Other IT",
];

const CARD = "rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-sm";

function scoreColor(score) {
  if (score == null) return "text-outline";
  if (score >= 70) return "text-secondary";
  if (score >= 45) return "text-tertiary";
  return "text-error";
}

function scoreLabel(value) {
  return value == null ? "N/A" : `${Math.round(value)}%`;
}

function ScoreBar({ label, value, weight }) {
  const width = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-label-sm">
        <span className="text-on-surface-variant">
          {label}
          {weight ? ` · ${Math.round(weight * 100)}%` : ""}
        </span>
        <span className={`font-semibold ${scoreColor(value)}`}>{scoreLabel(value)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-container">
        <div
          className={`h-full rounded-full transition-all duration-700 ${value == null ? "bg-outline-variant" : value >= 70 ? "bg-secondary" : value >= 45 ? "bg-tertiary-fixed" : "bg-error"}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function ScoreRing({ value }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const shown = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="currentColor" strokeWidth="6" className="text-surface-container" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (shown / 100) * circumference}
          className={`${scoreColor(value)} transition-all duration-700`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-title-md font-bold ${scoreColor(value)}`}>{value == null ? "--" : Math.round(value)}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-outline">score</span>
      </div>
    </div>
  );
}

function JobCard({ job, index }) {
  const [expanded, setExpanded] = useState(index < 2);
  const missing = job.missing_skills || [];
  const required = job.required_skills || [];

  return (
    <article className={`${CARD} overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg`}>
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-6">
        <ScoreRing value={job.score} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="mb-1 flex items-center gap-2 text-label-sm text-primary">
                <span className="rounded-full bg-primary-fixed px-2.5 py-0.5 font-semibold">#{index + 1}</span>
                <span>{job.career_interest}</span>
              </div>
              <h2 className="text-title-md text-on-surface sm:text-lg">{job.title}</h2>
              <p className="mt-0.5 text-body-sm text-on-surface-variant">{job.company || "Company not listed"}</p>
            </div>
            <span className="rounded-full bg-surface-container px-3 py-1 text-label-sm text-on-surface-variant">
              {job.min_experience_years != null
                ? `${job.min_experience_years} yr${job.min_experience_years === 1 ? "" : "s"}`
                : "Experience not stated"}
            </span>
          </div>

          <div className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
            <ScoreBar label="Profile relevance" value={job.cosine_score} weight={0.4} />
            <ScoreBar label="Skill match" value={job.skill_score} weight={0.4} />
            <ScoreBar label="Education" value={job.education_score} weight={0.1} />
            <ScoreBar label="Experience" value={job.experience_score} weight={0.1} />
          </div>
          <p className="mt-2 text-[11px] text-outline">
            Profile relevance shows how closely your profile matches the job description. Unavailable scores are excluded and weights are rescaled.
          </p>
        </div>
      </div>

      <div className="border-t border-outline-variant/30 bg-surface-container-low/40 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-sm font-semibold uppercase tracking-wide text-outline">Missing skills</span>
          {missing.length === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container/60 px-3 py-1 text-label-sm text-on-secondary-fixed-variant">
              <CheckCircle2 size={13} /> No missing required skills
            </span>
          ) : (
            missing.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 rounded-full border border-error/30 bg-error-container/60 px-3 py-1 text-label-sm text-error"
              >
                <XCircle size={13} /> {skill}
              </span>
            ))
          )}
        </div>

        {required.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-label-sm font-semibold uppercase tracking-wide text-outline">Required skills</span>
            {required.map((skill) => {
              const isMissing = missing.some((m) => m.toLowerCase() === skill.toLowerCase());
              return (
                <span
                  key={skill}
                  className={`rounded-full px-3 py-1 text-label-sm ${isMissing ? "bg-error-container/40 text-error line-through" : "bg-primary-fixed/60 text-on-primary-fixed-variant"}`}
                >
                  {skill}
                </span>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 inline-flex items-center gap-1 text-label-md text-primary hover:underline"
        >
          {expanded ? "Hide details" : "Show job details"}
          <ChevronDown size={15} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
        {expanded && (
          <p className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-surface p-4 text-body-sm leading-relaxed text-on-surface-variant">
            {job.description || "No description available."}
          </p>
        )}
      </div>
    </article>
  );
}

export default function MatchesPage() {
  const [interest, setInterest] = useState(CAREER_INTERESTS[0]);
  const [results, setResults] = useState([]);
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadLatest = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLatestMatch();
      setRun(data.run);
      setResults(data.results || []);
      if (data.run?.career_interest) setInterest(data.run.career_interest);
    } catch (err) {
      setError(err.data?.detail || "Could not load saved matches.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadLatest(), 0);
    return () => clearTimeout(timer);
  }, [loadLatest]);

  const topScore = useMemo(
    () => (results.length ? Math.max(...results.map((r) => r.score ?? 0)) : null),
    [results]
  );

  const handleMatch = async () => {
    setMatching(true);
    setError("");
    setNotice("");
    try {
      const data = await runMatch(interest);
      setRun({ id: data.run_id, career_interest: data.career_interest });
      setResults(data.results || []);
      setNotice(
        data.count
          ? `Matched ${data.count} jobs for ${data.career_interest}. Your results were saved.`
          : `No suitable jobs found for ${data.career_interest}.`
      );
    } catch (err) {
      setError(err.data?.detail || "Could not run matching. Please try again.");
    } finally {
      setMatching(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <section className={`${CARD} relative overflow-hidden p-6 md:p-8`}>
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary-fixed/40 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary-fixed px-3 py-1 text-label-sm font-semibold text-on-primary-fixed-variant">
              <Sparkles size={14} /> Match My Skills
            </div>
            <h1 className="text-headline-md">Find the jobs that fit your profile</h1>
            <p className="mt-2 max-w-2xl text-body-md text-on-surface-variant">
              Uses your confirmed CV skills, education, and experience to rank jobs by profile relevance, skill match,
              education, and experience. Results are saved to your account.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
            <label className="flex flex-1 flex-col gap-1 text-label-md text-on-surface lg:w-72">
              Career interest
              <select
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
                className="rounded-xl border border-outline-variant bg-surface px-3 py-2.5 text-body-sm text-on-surface"
              >
                {CAREER_INTERESTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleMatch}
              disabled={matching}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-label-md text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              {matching ? <LoaderCircle size={17} className="animate-spin" /> : <Target size={17} />}
              {matching ? "Matching..." : "Match My Skills"}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex flex-col gap-2 rounded-xl bg-error-container px-4 py-3 text-body-sm text-error sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </span>
          {error.toLowerCase().includes("confirm") && (
            <Link href="/userdashboard/cv" className="inline-flex items-center gap-1 font-semibold underline">
              Go to CV Extraction <ArrowRight size={14} />
            </Link>
          )}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-secondary-container/60 px-4 py-3 text-body-sm text-on-secondary-fixed-variant">
          {notice}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className={`${CARD} flex items-center gap-4 p-5`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed text-primary">
            <BriefcaseBusiness size={19} />
          </span>
          <div>
            <p className="text-label-sm text-outline">Ranked jobs</p>
            <p className="text-stat-counter text-on-surface">{results.length}</p>
          </div>
        </div>
        <div className={`${CARD} flex items-center gap-4 p-5`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-secondary">
            <TrendingUp size={19} />
          </span>
          <div>
            <p className="text-label-sm text-outline">Top score</p>
            <p className={`text-stat-counter ${scoreColor(topScore)}`}>
              {topScore == null ? "--" : Math.round(topScore)}
            </p>
          </div>
        </div>
        <div className={`${CARD} flex items-center gap-4 p-5`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant">
            <GraduationCap size={19} />
          </span>
          <div>
            <p className="text-label-sm text-outline">Career interest</p>
            <p className="mt-1 truncate text-title-md text-on-surface">{run?.career_interest || interest}</p>
          </div>
        </div>
      </section>

      {run && (
        <div className="flex items-center justify-between gap-3 text-body-sm text-outline">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 size={14} /> Saved match run #{run.id}
          </span>
          <button
            type="button"
            onClick={loadLatest}
            className="inline-flex items-center gap-1 hover:text-primary hover:underline"
          >
            <RotateCcw size={14} /> Reload saved results
          </button>
        </div>
      )}

      {loading ? (
        <div className={`${CARD} flex items-center justify-center gap-3 p-12 text-body-sm text-on-surface-variant`}>
          <LoaderCircle size={18} className="animate-spin text-primary" /> Loading your saved matches...
        </div>
      ) : results.length === 0 ? (
        <section className={`${CARD} flex flex-col items-center gap-3 px-6 py-16 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-container text-outline">
            <Search size={26} />
          </span>
          <h2 className="text-title-md text-on-surface">No suitable jobs found</h2>
          <p className="max-w-md text-body-sm text-on-surface-variant">
            Try another career interest, add more skills to your profile, or upload and confirm an updated CV.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleMatch}
              disabled={matching}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-label-md text-on-primary disabled:opacity-60"
            >
              <RotateCcw size={15} /> Try again
            </button>
            <Link
              href="/userdashboard/cv"
              className="inline-flex items-center gap-2 rounded-xl bg-surface-container px-4 py-2 text-label-md text-on-surface"
            >
              Update CV profile
            </Link>
          </div>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          {results.map((job, i) => (
            <JobCard key={`${job.job_id}-${i}`} job={job} index={i} />
          ))}
        </section>
      )}
    </div>
  );
}
