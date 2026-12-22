"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Calendar, ChevronDown, ChevronRight, Clock, GitCompareArrows, LineChart, Target, Trash2 } from "lucide-react";
import { deleteMatchRun, getMatchRun, getMatchHistory } from "@/services/matches";

const CARD = "rounded-2xl bg-surface-container-lowest p-6 shadow-sm";

function fmtDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
function fmtShort(value) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function scoreLabel(score) {
  if (score == null) return "No score";
  if (score >= 70) return "Strong";
  if (score >= 50) return "Good";
  if (score >= 30) return "Fair";
  return "Low";
}
function scoreClass(score) {
  if (score == null) return "text-outline";
  if (score >= 50) return "text-secondary";
  if (score >= 30) return "text-tertiary";
  return "text-error";
}

function ProgressChart({ runs }) {
  const data = [...runs].reverse().filter((r) => r.best_score != null);
  if (data.length < 2) {
    return (
      <div className="mt-5 rounded-xl bg-surface-container-low p-5 text-body-sm text-on-surface-variant">
        Progress over time appears here once you have 2 or more runs.
      </div>
    );
  }
  const w = 640;
  const h = 220;
  const pad = { l: 36, r: 16, t: 16, b: 32 };
  const xs = data.map((_, i) => pad.l + (i * (w - pad.l - pad.r)) / (data.length - 1));
  const ys = data.map((r) => pad.t + (1 - (r.best_score || 0) / 100) * (h - pad.t - pad.b));
  const points = xs.map((x, i) => `${x},${ys[i]}`).join(" ");
  return (
    <div className="mt-5 overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="min-w-[420px] w-full" role="img" aria-label="Best score per run">
        {[0, 25, 50, 75, 100].map((v) => {
          const y = pad.t + (1 - v / 100) * (h - pad.t - pad.b);
          return (
            <g key={v}>
              <line x1={pad.l} x2={w - pad.r} y1={y} y2={y} stroke="currentColor" className="text-outline-variant/40" strokeDasharray="4 4" />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" fontSize="10" className="fill-outline">{v}</text>
            </g>
          );
        })}
        <polyline fill="none" stroke="currentColor" strokeWidth="2.5" className="text-primary" points={points} />
        {data.map((r, i) => (
          <g key={r.id}>
            <circle cx={xs[i]} cy={ys[i]} r="4" className="fill-primary" />
            <text x={xs[i]} y={h - 8} textAnchor="middle" fontSize="10" className="fill-on-surface-variant">{fmtShort(r.created_at)}</text>
          </g>
        ))}
      </svg>
      <p className="mt-2 text-label-sm text-outline">Best score (%) per run, oldest to newest. If you changed your profile between runs, compare runs below.</p>
    </div>
  );
}

function RunResults({ run }) {
  const results = run?.results || [];
  if (!run) return null;
  if (results.length === 0) return <p className="mt-4 text-body-sm text-on-surface-variant">No jobs were saved for this run.</p>;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-body-sm">
        <thead>
          <tr className="border-b border-outline-variant/40 text-label-sm uppercase tracking-wider text-on-surface-variant">
            <th className="py-2 pr-3">Job</th>
            <th className="py-2 pr-3">Company</th>
            <th className="py-2 pr-3">Match</th>
            <th className="py-2">Missing skills</th>
          </tr>
        </thead>
        <tbody>
          {results.map((r, i) => (
            <tr key={`${r.job_id}-${i}`} className="border-b border-outline-variant/20 align-top">
              <td className="py-3 pr-3 text-on-surface">{r.title}</td>
              <td className="py-3 pr-3 text-on-surface-variant">{r.company || "—"}</td>
              <td className={`py-3 pr-3 font-semibold ${scoreClass(r.score)}`}>{Math.round(r.score ?? 0)}%</td>
              <td className="py-3 text-on-surface-variant">{(r.missing_skills || []).slice(0, 4).join(", ") || "None"}{(r.missing_skills || []).length > 4 ? "…" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function HistoryPage() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [details, setDetails] = useState({});
  const [loadingId, setLoadingId] = useState(null);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getMatchHistory();
        if (!active) return;
        const list = (data?.runs || []).filter((r) => (r.best_score ?? 0) >= 25 && (r.jobs_found ?? 0) > 0);
        setRuns(list);
        if (list.length >= 2) {
          setCompareA(String(list[1].id));
          setCompareB(String(list[0].id));
        } else if (list.length === 1) {
          setCompareB(String(list[0].id));
        }
      } catch (err) {
        if (active) setError(err.data?.detail || "Could not load match history.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const ensureDetail = async (id) => {
    if (details[id]) return details[id];
    setLoadingId(id);
    try {
      const data = await getMatchRun(id);
      setDetails((d) => ({ ...d, [id]: data }));
      return data;
    } catch (err) {
      setError(err.data?.detail || "Could not load this run.");
      return null;
    } finally {
      setLoadingId(null);
    }
  };

  const toggleRun = async (id) => {
    if (openId === id) { setOpenId(null); return; }
    setOpenId(id);
    await ensureDetail(id);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setDeleting(true);
    try {
      await deleteMatchRun(id);
      setRuns((rs) => rs.filter((r) => r.id !== id));
      setDetails((d) => { const n = { ...d }; delete n[id]; return n; });
      if (openId === id) setOpenId(null);
      if (String(compareA) === String(id)) setCompareA("");
      if (String(compareB) === String(id)) setCompareB("");
      setPendingDelete(null);
    } catch (err) {
      setError(err.data?.detail || "Could not delete this run.");
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    const ids = [compareA, compareB].filter(Boolean);
    ids.forEach((id) => {
      if (details[id]) return;
      getMatchRun(id)
        .then((data) => setDetails((d) => (d[id] ? d : { ...d, [id]: data })))
        .catch((err) => setError(err.data?.detail || "Could not load this run."));
    });
  }, [compareA, compareB, details]);

  const compare = useMemo(() => {
    const a = details[compareA];
    const b = details[compareB];
    if (!a || !b || String(compareA) === String(compareB)) return null;
    const aMap = new Map((a.results || []).map((r) => [r.job_id, r]));
    const bMap = new Map((b.results || []).map((r) => [r.job_id, r]));
    const added = (b.results || []).filter((r) => !aMap.has(r.job_id));
    const dropped = (a.results || []).filter((r) => !bMap.has(r.job_id));
    const changed = (b.results || []).filter((r) => aMap.has(r.job_id)).map((r) => ({ ...r, prev: aMap.get(r.job_id).score }))
      .filter((r) => Math.round((r.score ?? 0) * 10) !== Math.round((r.prev ?? 0) * 10))
      .sort((x, y) => (y.score - y.prev) - (x.score - x.prev));
    return { a, b, added, dropped, changed };
  }, [details, compareA, compareB]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div>
        <h1 className="text-headline-md">Match history</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Review past match runs and see how your results change over time.</p>
      </div>

      {error && <div className="rounded-xl bg-error-container px-4 py-3 text-body-sm text-error">{error}</div>}

      <section className={CARD}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed text-primary"><LineChart size={20} /></span>
          <div>
            <h2 className="text-headline-sm">Progress over time</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">Best match score from each run.</p>
          </div>
        </div>
        {!loading && <ProgressChart runs={runs} />}
      </section>

      <section className={CARD}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-container text-secondary"><GitCompareArrows size={20} /></span>
          <div>
            <h2 className="text-headline-sm">Compare two runs</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">See which jobs were added or dropped and how scores changed.</p>
          </div>
        </div>
        {runs.length < 2 ? (
          <p className="mt-5 text-body-sm text-on-surface-variant">Run matching at least twice to compare results.</p>
        ) : (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-label-md text-on-surface">Older run
                <select value={compareA} onChange={(e) => setCompareA(e.target.value)} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm">
                  <option value="">Select a run</option>
                  {runs.map((r) => <option key={r.id} value={r.id}>{fmtDate(r.created_at)} — {r.career_interest}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-label-md text-on-surface">Newer run
                <select value={compareB} onChange={(e) => setCompareB(e.target.value)} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-body-sm">
                  <option value="">Select a run</option>
                  {runs.map((r) => <option key={r.id} value={r.id}>{fmtDate(r.created_at)} — {r.career_interest}</option>)}
                </select>
              </label>
            </div>
            {compareA && compareB && compareA === compareB && <p className="mt-3 text-body-sm text-on-surface-variant">Pick two different runs to compare.</p>}
            {compare && (
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl bg-surface-container-low p-4">
                  <p className="text-label-md text-on-surface">Added jobs</p>
                  {compare.added.length === 0 ? <p className="mt-2 text-body-sm text-on-surface-variant">None</p> : <ul className="mt-2 flex flex-col gap-1 text-body-sm text-on-surface-variant">{compare.added.map((r) => <li key={r.job_id}>+ {r.title} <span className={scoreClass(r.score)}>({Math.round(r.score ?? 0)}%)</span></li>)}</ul>}
                </div>
                <div className="rounded-xl bg-surface-container-low p-4">
                  <p className="text-label-md text-on-surface">Dropped jobs</p>
                  {compare.dropped.length === 0 ? <p className="mt-2 text-body-sm text-on-surface-variant">None</p> : <ul className="mt-2 flex flex-col gap-1 text-body-sm text-on-surface-variant">{compare.dropped.map((r) => <li key={r.job_id}>− {r.title} <span className="text-outline">({Math.round(r.score ?? 0)}%)</span></li>)}</ul>}
                </div>
                <div className="rounded-xl bg-surface-container-low p-4">
                  <p className="text-label-md text-on-surface">Score changes</p>
                  {compare.changed.length === 0 ? <p className="mt-2 text-body-sm text-on-surface-variant">No score changes for shared jobs.</p> : <ul className="mt-2 flex flex-col gap-1 text-body-sm text-on-surface-variant">{compare.changed.map((r) => { const diff = Math.round((r.score ?? 0) - (r.prev ?? 0)); return <li key={r.job_id}>{r.title} <span className={diff >= 0 ? "text-secondary" : "text-error"}>{diff >= 0 ? "+" : ""}{diff}%</span></li>; })}</ul>}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {(loading || runs.length > 0) && (
      <section className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline-sm">Past match runs</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">Newest first. Click a run to open its saved results.</p>
          </div>
          <span className="text-label-md text-on-surface-variant">{runs.length} run{runs.length === 1 ? "" : "s"}</span>
        </div>

        {loading ? (
          <p className="mt-6 text-body-sm text-on-surface-variant">Loading history...</p>
        ) : (
          <div className="mt-5 flex flex-col gap-3">
            {runs.map((run) => {
              const open = openId === run.id;
              return (
                <div key={run.id} className="rounded-xl bg-surface-container-low">
                  <div className="flex w-full items-center gap-2 p-4">
                    <button type="button" onClick={() => toggleRun(run.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-container-high text-primary">
                        <Target size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <p className="text-title-md text-on-surface">{run.career_interest}</p>
                          <span className={`text-label-md font-semibold ${scoreClass(run.best_score)}`}>
                            {run.best_score == null ? "--" : `${Math.round(run.best_score)}%`} <span className="font-normal text-on-surface-variant">best · {scoreLabel(run.best_score)}</span>
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-on-surface-variant">
                          <span className="inline-flex items-center gap-1"><Calendar size={14} />{fmtDate(run.created_at)}</span>
                          <span className="inline-flex items-center gap-1"><BriefcaseBusiness size={14} />{run.jobs_found} job{run.jobs_found === 1 ? "" : "s"} found</span>
                        </div>
                      </div>
                      <ChevronDown size={18} className={`shrink-0 text-outline transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(run)}
                      className="shrink-0 rounded-lg p-2 text-outline hover:bg-error-container hover:text-error"
                      aria-label="Delete run"
                      title="Delete run"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  {open && (
                    <div className="border-t border-outline-variant/30 px-4 pb-4">
                      {loadingId === run.id && !details[run.id] ? (
                        <p className="mt-4 text-body-sm text-on-surface-variant">Loading results...</p>
                      ) : (
                        <RunResults run={details[run.id]} />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {!loading && runs.length > 0 && (
        <p className="flex items-center gap-2 text-body-sm text-outline">
          <Clock size={14} /> Tip: after adding a skill to your profile, run a new match and use “Compare two runs” to see the impact.
        </p>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 px-4" role="dialog" aria-modal="true" aria-label="Confirm delete">
          <div className="w-full max-w-sm rounded-2xl bg-surface-container-lowest p-6 shadow-xl">
            <h2 className="text-headline-sm text-on-surface">Delete this match run?</h2>
            <p className="mt-2 text-body-sm text-on-surface-variant">
              This will permanently remove the saved results for <span className="text-on-surface">{pendingDelete.career_interest}</span> ({fmtDate(pendingDelete.created_at)}). This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setPendingDelete(null)} disabled={deleting} className="rounded-xl bg-surface-container px-4 py-2 text-label-md text-on-surface disabled:opacity-60">
                Cancel
              </button>
              <button type="button" onClick={confirmDelete} disabled={deleting} className="rounded-xl bg-error px-4 py-2 text-label-md text-on-error disabled:opacity-60">
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
