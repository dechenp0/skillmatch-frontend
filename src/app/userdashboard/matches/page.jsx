"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  GraduationCap,
  LoaderCircle,
  RotateCcw,
  Search,
  Sparkles,
  TrendingUp,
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

const CUSTOM_INTEREST = "__custom__";

const FILTERS = [
  { id: "all", label: "All jobs", min: 0 },
  { id: "good", label: "Good or better (50%+)", min: 50 },
  { id: "strong", label: "Strong matches (70%+)", min: 70 },
];

const CARD = "rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-sm";

/* ---------- plain-language helpers ---------- */

// One place that turns a 0-100 number into a word, a colour and a short meaning.
function band(score) {
  if (score == null) {
    return { label: "Not available", text: "text-outline", bar: "bg-outline-variant", chip: "bg-surface-container text-on-surface-variant" };
  }
  if (score >= 70) {
    return { label: "Strong match", text: "text-secondary", bar: "bg-secondary", chip: "bg-secondary-container/60 text-on-secondary-fixed-variant" };
  }
  if (score >= 50) {
    return { label: "Good match", text: "text-secondary", bar: "bg-secondary", chip: "bg-secondary-container/60 text-on-secondary-fixed-variant" };
  }
  if (score >= 30) {
    return { label: "Fair match", text: "text-tertiary", bar: "bg-tertiary-fixed", chip: "bg-tertiary-fixed text-on-tertiary-fixed-variant" };
  }
  return { label: "Low match", text: "text-error", bar: "bg-error", chip: "bg-error-container/60 text-error" };
}

function pct(value) {
  return value == null ? "" : `${Math.round(value)}%`;
}

function experienceText(years) {
  if (years == null) return "Experience not stated";
  if (years === 0) return "Open to freshers";
  return `Asks for ${years} year${years === 1 ? "" : "s"} of experience`;
}

function matchAdvice(score, missingCount) {
  if (score == null) return "";
  if (score >= 70) return "Your profile fits this job well. Consider applying.";
  if (score >= 50) {
    return missingCount > 0
      ? "A good fit. Learning the skills listed below would make you a stronger candidate."
      : "A good fit for your profile.";
  }
  if (score >= 30) return "Some of your profile fits. You would need to build a few more skills first.";
  return "Your profile has little in common with this job right now.";
}

/* ---------- small components ---------- */

function MatchRing({ value }) {
  const b = band(value);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const shown = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="flex w-24 shrink-0 flex-col items-center gap-1.5 sm:w-28">
      <div className="relative h-24 w-24" role="img" aria-label={`Overall match ${pct(value) || "not available"}, ${b.label}`}>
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
            className={`${b.text} transition-all duration-700 motion-reduce:transition-none`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-title-md font-bold ${b.text}`}>{value == null ? "--" : pct(value)}</span>
        </div>
      </div>
      <span className={`rounded-full px-2.5 py-0.5 text-center text-label-sm font-semibold ${b.chip}`}>{b.label}</span>
    </div>
  );
}

function Factor({ title, hint, status, value }) {
  const counted = value != null;
  const b = band(value);
  const width = counted ? Math.max(0, Math.min(100, value)) : 0;
  return (
    <div className="rounded-xl bg-surface-container-low/60 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-label-md font-semibold text-on-surface">{title}</span>
        <span className={`text-label-sm font-semibold ${counted ? b.text : "text-outline"}`}>{counted ? pct(value) : "Not counted"}</span>
      </div>
      <div
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-container"
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={counted ? Math.round(value) : undefined}
      >
        <div className={`h-full rounded-full transition-all duration-700 motion-reduce:transition-none ${b.bar}`} style={{ width: `${width}%` }} />
      </div>
      <p className="mt-2 text-body-sm font-medium text-on-surface">{status}</p>
      <p className="text-label-sm text-on-surface-variant">{hint}</p>
    </div>
  );
}

function SkillChip({ children, have }) {
  return have ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container/60 px-3 py-1 text-label-sm text-on-secondary-fixed-variant">
      <CheckCircle2 size={13} aria-hidden="true" /> {children}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed px-3 py-1 text-label-sm text-on-tertiary-fixed-variant">
      <BookOpen size={13} aria-hidden="true" /> {children}
    </span>
  );
}

function JobCard({ job, index }) {
  const [expanded, setExpanded] = useState(false);
  const missing = job.missing_skills || [];
  const required = job.required_skills || [];
  const missingSet = new Set(missing.map((s) => s.toLowerCase()));
  const haveSkills = required.filter((s) => !missingSet.has(s.toLowerCase()));

  const skillStatus =
    required.length === 0
      ? "The employer did not list specific skills"
      : `You have ${haveSkills.length} of ${required.length} required skills`;

  const educationStatus =
    job.education_score == null
      ? "The employer did not state a requirement"
      : job.education_score >= 100
        ? "Your education meets the requirement"
        : job.education_score > 0
          ? "Your education partly meets the requirement"
          : "Your education is below the requirement";

  const experienceStatus =
    job.experience_score == null
      ? "The employer did not state a requirement"
      : job.experience_score >= 100
        ? "Your experience meets the requirement"
        : "You have less experience than the job asks for";

  return (
    <article className={`${CARD} overflow-hidden`}>
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-6">
        <MatchRing value={job.score} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-label-sm text-on-surface-variant">
                Rank {index + 1} for {job.career_interest}
              </p>
              <h2 className="mt-0.5 text-title-md text-on-surface sm:text-lg">{job.title}</h2>
              <p className="mt-0.5 text-body-sm text-on-surface-variant">{job.company || "Company not listed"}</p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-label-sm ${
                job.min_experience_years === 0 ? "bg-secondary-container/60 text-on-secondary-fixed-variant" : "bg-surface-container text-on-surface-variant"
              }`}
            >
              {experienceText(job.min_experience_years)}
            </span>
          </div>

          <p className="mt-3 text-body-sm text-on-surface-variant">{matchAdvice(job.score, missing.length)}</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Factor
              title="Profile similarity"
              value={job.cosine_score}
              status={band(job.cosine_score).label === "Not available" ? "Not available" : `${band(job.cosine_score).label.replace(" match", "")} similarity`}
              hint="How much this job's description talks about the skills you have"
            />
            <Factor title="Skills" value={job.skill_score} status={skillStatus} hint="Your skills compared with the skills the job lists" />
            <Factor title="Education" value={job.education_score} status={educationStatus} hint="Your degree compared with what the job asks" />
            <Factor
              title="Experience"
              value={job.experience_score}
              status={experienceStatus}
              hint={job.min_experience_years === 0 ? "This job accepts freshers" : experienceText(job.min_experience_years)}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-outline-variant/30 bg-surface-container-low/40 px-5 py-4 sm:px-6">
        {haveSkills.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 text-label-md font-semibold text-on-surface">Skills you already have</p>
            <div className="flex flex-wrap gap-2">
              {haveSkills.map((skill) => (
                <SkillChip key={skill} have>
                  {skill}
                </SkillChip>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="mb-1.5 text-label-md font-semibold text-on-surface">Skills to learn for this job</p>
          {missing.length === 0 ? (
            <p className="inline-flex items-center gap-1.5 text-body-sm text-on-surface-variant">
              <CheckCircle2 size={15} className="text-secondary" aria-hidden="true" />
              {required.length > 0 ? "You have every skill this job lists." : "No skills listed for this job."}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {missing.map((skill) => (
                  <SkillChip key={skill}>{skill}</SkillChip>
                ))}
              </div>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">Learning these would raise your match for this job.</p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-4 inline-flex items-center gap-1 text-label-md text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {expanded ? "Hide job description" : "Read job description"}
          <ChevronDown size={15} className={`transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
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

function HowScoringWorks() {
  return (
    <details className={`${CARD} group px-5 py-4`}>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-label-md font-semibold text-on-surface">
        <CircleHelp size={16} className="text-primary" aria-hidden="true" />
        How is the match percentage worked out?
        <ChevronDown size={15} className="ml-auto transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-3 space-y-2 text-body-sm text-on-surface-variant">
        <p>Each job gets one overall percentage. It combines four checks:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong className="text-on-surface">Skills (40%)</strong>: how many of the skills the job lists you already have.</li>
          <li><strong className="text-on-surface">Profile similarity (40%)</strong>: how closely the wording of your CV matches the job description.</li>
          <li><strong className="text-on-surface">Education (10%)</strong>: whether your degree level meets what the job asks.</li>
          <li><strong className="text-on-surface">Experience (10%)</strong>: whether your work experience meets what the job asks.</li>
        </ul>
        <p>
          If a job does not state an education or experience requirement, that check is marked &quot;Not counted&quot; and the other checks
          carry the weight. The percentage is for comparing jobs with each other. It is not the chance of being hired.
        </p>
      </div>
    </details>
  );
}

/* ---------- page ---------- */

export default function MatchesPage() {
  const [interest, setInterest] = useState(CAREER_INTERESTS[0]);
  const [customInterest, setCustomInterest] = useState("");
  const [results, setResults] = useState([]);
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");

  const loadLatest = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLatestMatch();
      setRun(data.run);
      setResults(data.results || []);
      if (data.run?.career_interest) {
        if (CAREER_INTERESTS.includes(data.run.career_interest)) {
          setInterest(data.run.career_interest);
          setCustomInterest("");
        } else {
          setInterest(CUSTOM_INTEREST);
          setCustomInterest(data.run.career_interest);
        }
      }
    } catch (err) {
      setError(err.data?.detail || "We could not load your saved results. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadLatest(), 0);
    return () => clearTimeout(timer);
  }, [loadLatest]);

  const best = useMemo(() => (results.length ? Math.max(...results.map((r) => r.score ?? 0)) : null), [results]);

  const activeFilter = FILTERS.find((f) => f.id === filter) || FILTERS[0];
  const visible = useMemo(() => results.filter((r) => (r.score ?? 0) >= activeFilter.min), [results, activeFilter]);

  const selectedInterest = interest === CUSTOM_INTEREST ? customInterest.trim() : interest;

  const handleMatch = async () => {
    if (!selectedInterest) {
      setError("Please choose a field or type the kind of job you want.");
      return;
    }
    setMatching(true);
    setError("");
    setNotice("");
    setFilter("all");
    try {
      const data = await runMatch(selectedInterest);
      setRun({ id: data.run_id, career_interest: data.career_interest });
      setResults(data.results || []);
      setNotice(
        data.count
          ? `Found ${data.count} job${data.count === 1 ? "" : "s"} for "${data.career_interest}", best match first. Your results are saved.`
          : ""
      );
    } catch (err) {
      setError(err.data?.detail || "We could not match your profile. Please try again.");
    } finally {
      setMatching(false);
    }
  };

  const neverMatched = !run && results.length === 0;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <section className={`${CARD} relative overflow-hidden p-6 md:p-8`}>
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary-fixed/40 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-headline-md">Find jobs that fit your profile</h1>
            <p className="mt-2 max-w-2xl text-body-md text-on-surface-variant">
              Choose the kind of work you want. We compare your confirmed CV with jobs in that field and rank them from best to worst
              match, with the skills you still need for each one.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
            <label className="flex flex-1 flex-col gap-1 text-label-md text-on-surface lg:w-72">
              What kind of job do you want?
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
                <option value={CUSTOM_INTEREST}>Other (type your own)</option>
              </select>
              {interest === CUSTOM_INTEREST && (
                <input
                  type="text"
                  value={customInterest}
                  onChange={(e) => setCustomInterest(e.target.value)}
                  placeholder="e.g. UI/UX, Product Design, Cloud Security"
                  maxLength={80}
                  className="mt-2 rounded-xl border border-outline-variant bg-surface px-3 py-2.5 text-body-sm text-on-surface placeholder:text-outline"
                />
              )}
            </label>
            <button
              type="button"
              onClick={handleMatch}
              disabled={matching}
              className="inline-flex h-[42px] items-center justify-center gap-2 self-end rounded-xl bg-primary px-5 text-label-md text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {matching ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : null}
              {matching ? "Matching..." : "Match my skills"}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-col gap-2 rounded-xl bg-error-container px-4 py-3 text-body-sm text-error sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} aria-hidden="true" /> {error}
          </span>
          {error.toLowerCase().includes("confirm") && (
            <Link href="/userdashboard/cv" className="inline-flex items-center gap-1 font-semibold underline">
              Go to your CV profile <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl bg-secondary-container/60 px-4 py-3 text-body-sm text-on-secondary-fixed-variant">
          {notice}
        </div>
      )}

      {results.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className={`${CARD} flex items-center gap-4 p-5`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed text-primary">
              <BriefcaseBusiness size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="text-label-sm text-on-surface-variant">Jobs found</p>
              <p className="text-stat-counter text-on-surface">{results.length}</p>
            </div>
          </div>
          <div className={`${CARD} flex items-center gap-4 p-5`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-secondary">
              <TrendingUp size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="text-label-sm text-on-surface-variant">Your best match</p>
              <p className={`text-stat-counter ${band(best).text}`}>
                {pct(best)} <span className="text-label-md font-semibold">{band(best).label}</span>
              </p>
            </div>
          </div>
          <div className={`${CARD} flex items-center gap-4 p-5`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant">
              <GraduationCap size={19} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-label-sm text-on-surface-variant">Field you chose</p>
              <p className="truncate text-title-md text-on-surface">{run?.career_interest || interest}</p>
            </div>
          </div>
        </section>
      )}

      {run && results.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter jobs by match">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`rounded-full px-3.5 py-1.5 text-label-md transition-colors ${
                  filter === f.id ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={loadLatest} className="inline-flex items-center gap-1 text-body-sm text-on-surface-variant hover:text-primary hover:underline">
            <RotateCcw size={14} aria-hidden="true" /> Reload my last results
          </button>
        </div>
      )}

      {results.length > 0 && <HowScoringWorks />}

      {loading ? (
        <div className={`${CARD} flex items-center justify-center gap-3 p-12 text-body-sm text-on-surface-variant`}>
          <LoaderCircle size={18} className="animate-spin text-primary" aria-hidden="true" /> Loading your saved results...
        </div>
      ) : neverMatched ? (
        <section className={`${CARD} flex flex-col items-center gap-3 px-6 py-16 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-fixed text-primary">
            <Sparkles size={26} aria-hidden="true" />
          </span>
          <h2 className="text-title-md text-on-surface">Ready to find your matches</h2>
          <p className="max-w-md text-body-sm text-on-surface-variant">
            Pick the kind of job you want above, then choose &quot;Match my skills&quot;. Make sure your CV profile is confirmed first.
          </p>
          <Link href="/userdashboard/cv" className="mt-2 inline-flex items-center gap-2 rounded-xl bg-surface-container px-4 py-2 text-label-md text-on-surface">
            Check my CV profile
          </Link>
        </section>
      ) : results.length === 0 ? (
        <section className={`${CARD} flex flex-col items-center gap-3 px-6 py-16 text-center`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-container text-outline">
            <Search size={26} aria-hidden="true" />
          </span>
          <h2 className="text-title-md text-on-surface">No suitable jobs found in {run?.career_interest || interest}</h2>
          <p className="max-w-md text-body-sm text-on-surface-variant">
            Try a different field, add more skills to your CV profile, or upload a newer CV.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleMatch}
              disabled={matching}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-label-md text-on-primary disabled:opacity-60"
            >
              <RotateCcw size={15} aria-hidden="true" /> Try again
            </button>
            <Link href="/userdashboard/cv" className="inline-flex items-center gap-2 rounded-xl bg-surface-container px-4 py-2 text-label-md text-on-surface">
              Update my CV profile
            </Link>
          </div>
        </section>
      ) : visible.length === 0 ? (
        <section className={`${CARD} px-6 py-12 text-center text-body-sm text-on-surface-variant`}>
          No jobs reach {activeFilter.min}% for this field. Choose &quot;All jobs&quot; to see every result.
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          {visible.map((job, i) => (
            <JobCard key={`${job.job_id}-${i}`} job={job} index={results.indexOf(job)} />
          ))}
        </section>
      )}
    </div>
  );
}