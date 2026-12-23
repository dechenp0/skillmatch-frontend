"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, BriefcaseBusiness, CheckCircle2, Circle, Target } from "lucide-react";
import { useUser } from "@/components/dashboardcomponents/UserContext";
import { getProfile } from "@/services/cv";
import { getLatestMatch } from "@/services/matches";

const CARD = "transition-all duration-300 hover:-translate-y-1 hover:shadow-lg";

function band(score) {
  if (score == null) return { label: "No score", text: "text-outline" };
  if (score >= 70) return { label: "Strong match", text: "text-secondary" };
  if (score >= 50) return { label: "Good match", text: "text-secondary" };
  if (score >= 30) return { label: "Fair match", text: "text-tertiary" };
  return { label: "Low match", text: "text-error" };
}

function fmtDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function DashboardPage() {
  const user = useUser();
  const [profile, setProfile] = useState(null);
  const [latest, setLatest] = useState({ run: null, results: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [p, l] = await Promise.all([getProfile(), getLatestMatch()]);
        if (!active) return;
        setProfile(p);
        setLatest(l || { run: null, results: [] });
      } catch {
        if (!active) return;
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const firstName = (user?.name || "there").split(" ")[0];
  const skills = profile?.skills || [];
  const education = profile?.education || [];
  const experiences = profile?.experiences || [];
  const cv = profile?.cv;
  const results = useMemo(() => (latest?.results || []).filter((r) => (r.score ?? 0) >= 25), [latest]);
  const run = latest?.run;
  const best = results.length ? Math.max(...results.map((r) => r.score ?? 0)) : null;
  const hasMatch = results.length > 0 && best >= 25;
  const top3 = [...results].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 3);

  const skillsToLearn = useMemo(() => {
    const counts = new Map();
    for (const r of results) {
      for (const s of r.missing_skills || []) {
        const key = s.trim();
        if (!key) continue;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
  }, [results]);

  const checklist = [
    { label: "CV uploaded", ok: !!cv },
    { label: "Skills added", ok: skills.length > 0 },
    { label: "Education added", ok: education.length > 0 },
    { label: "Experience stated", ok: experiences.length > 0 },
    { label: "Profile confirmed", ok: cv?.status === "confirmed" },
  ];
  const doneCount = checklist.filter((c) => c.ok).length;
  const progress = (doneCount / checklist.length) * 100;

  const stats = [
    {
      label: "Latest match score",
      value: best == null ? "--" : `${Math.round(best)}%`,
      hint: run ? `${band(best).label} · ${run.career_interest}` : "Run your first match to see it here",
      valueClass: best == null ? "text-on-surface" : band(best).text,
    },
    { label: "Skills in profile", value: String(skills.length), hint: skills.length ? "Skills detected from your CV/profile" : "Skills are detected from your CV", valueClass: "text-on-surface" },
  ];

  if (loading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div>
          <h1 className="text-headline-md">Welcome back, {firstName}</h1>
          <p className="mt-1 text-body-md text-on-surface-variant">Loading your overview...</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-container-low" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-surface-container-low" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div>
        <h1 className="text-headline-md">Welcome back, {firstName}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {run ? "Here is a snapshot of your latest job matches and what to improve next." : "This is where your job matches will appear. First, let's get your profile ready."}
        </p>
      </div>

      <section className="grid gap-6 md:grid-cols-2">
        {stats.map((s) => (
          <div key={s.label} className={`flex flex-col gap-2 rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${CARD}`}>
            <span className="text-label-sm uppercase tracking-wider text-on-surface-variant">{s.label}</span>
            <span className={`text-stat-counter ${s.valueClass}`}>{loading ? "â€¦" : s.value}</span>
            <span className="text-body-sm text-outline">{s.hint}</span>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {hasMatch && (
        <section className={`rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${CARD}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-headline-sm">Your best matches</h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">Top jobs from your latest run.</p>
            </div>
            <Link href="/userdashboard/matches" className="inline-flex items-center gap-1 text-label-md text-primary hover:underline">
              View all results <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <p className="mt-6 text-body-sm text-on-surface-variant">Loading matches...</p>
          ) : (
            <div className="mt-5 flex flex-col gap-3">
              {top3.map((job, i) => (
                <div key={`${job.job_id}-${i}`} className="flex items-center justify-between gap-4 rounded-xl bg-surface-container-low p-4">
                  <div className="min-w-0">
                    <p className="truncate text-title-md text-on-surface">{job.title}</p>
                    <p className="truncate text-body-sm text-on-surface-variant">{job.company || "Company not listed"}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-title-md font-bold ${band(job.score).text}`}>{Math.round(job.score ?? 0)}%</p>
                    <p className="text-label-sm text-on-surface-variant">{band(job.score).label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        )}

        <section className={`rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${CARD}`}>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tertiary-fixed text-on-tertiary-fixed-variant">
              <BookOpen size={20} />
            </span>
            <div>
              <h2 className="text-headline-sm">Skills to learn next</h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">Missing skills that appear most often across your latest results.</p>
            </div>
          </div>
          {loading ? (
            <p className="mt-6 text-body-sm text-on-surface-variant">Loading skills...</p>
          ) : !run || !hasMatch ? (
            <p className="mt-6 text-body-sm text-on-surface-variant">Run a match to see which skills to learn next.</p>
          ) : skillsToLearn.length === 0 ? (
            <p className="mt-6 text-body-sm text-on-surface-variant">Great news â€” you already cover the listed skills in your latest matches.</p>
          ) : (
            <div className="mt-5 flex flex-col gap-3">
              {skillsToLearn.map(([name, count]) => (
                <div key={name} className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-low px-4 py-3">
                  <span className="text-label-md text-on-surface">{name}</span>
                  <span className="text-body-sm text-on-surface-variant">
                    appears in {count} of {results.length} job{results.length === 1 ? "" : "s"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={`rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${CARD}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-headline-sm">Your skills</h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">Skills from your confirmed profile.</p>
            </div>
            <Link href="/userdashboard/profile" className="inline-flex items-center gap-1 text-label-md text-primary hover:underline">
              Edit profile <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <p className="mt-6 text-body-sm text-on-surface-variant">Loading skills...</p>
          ) : skills.length === 0 ? (
            <p className="mt-6 text-body-sm text-on-surface-variant">
              No skills yet. <Link href="/userdashboard/cv" className="text-primary underline">Upload your CV</Link> to extract skills.
            </p>
          ) : (
            <div className="mt-5 flex flex-wrap gap-2">
              {skills.map((s) => (
                <span key={s.id || s.name} className="rounded-full bg-primary-fixed/60 px-3 py-1 text-label-md text-on-primary-fixed-variant">
                  {s.name}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className={`rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${CARD}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-headline-sm">Profile completeness</h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">Missing items can make matching less accurate.</p>
            </div>
            <span className="text-label-md text-primary">{doneCount}/{checklist.length}</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-container">
            <div className="h-2 rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <ul className="mt-5 flex flex-col gap-3">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-body-sm">
                {item.ok ? <CheckCircle2 size={18} className="text-secondary" /> : <Circle size={18} className="text-outline" />}
                <span className={item.ok ? "text-on-surface" : "text-on-surface-variant"}>{item.label}</span>
                {!item.ok && <span className="ml-auto text-label-sm text-tertiary">Missing</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={`rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${CARD}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-fixed text-primary">
              <Target size={20} />
            </span>
            <div>
              <h2 className="text-headline-sm">Latest match summary</h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">A quick look at your most recent match run.</p>
            </div>
          </div>
          <Link href="/userdashboard/history" className="inline-flex items-center gap-1 text-label-md text-primary hover:underline">
            View history <ArrowRight size={15} />
          </Link>
        </div>
        {loading ? (
          <p className="mt-6 text-body-sm text-on-surface-variant">Loading summary...</p>
        ) : !run || !hasMatch ? (
          <div className="mt-6 rounded-xl bg-surface-container-low p-5 text-body-sm text-on-surface-variant">
            No strong matches yet. <Link href="/userdashboard/matches" className="text-primary underline">Find matches</Link> to see results here.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-surface-container-low p-4">
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Career interest</p>
              <p className="mt-2 text-title-md text-on-surface">{run.career_interest}</p>
            </div>
            <div className="rounded-xl bg-surface-container-low p-4">
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Date</p>
              <p className="mt-2 text-title-md text-on-surface">{fmtDate(run.created_at)}</p>
            </div>
            <div className="rounded-xl bg-surface-container-low p-4">
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Jobs found</p>
              <p className="mt-2 text-title-md text-on-surface">{results.length}</p>
            </div>
            <div className="rounded-xl bg-surface-container-low p-4">
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Best score</p>
              <p className={`mt-2 text-title-md font-bold ${band(best).text}`}>{best == null ? "--" : `${Math.round(best)}%`}</p>
              <p className="text-body-sm text-on-surface-variant">{band(best).label}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}


