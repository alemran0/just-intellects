import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FloatingCompareBar } from "../components/FloatingCompareBar";
import { EmptyState, FacultyAvatar, LoadingState, PageHeader } from "../components/SharedUI";
import { usePlanner } from "../context/PlannerContext";
import { getFaculty, getGaps, getOpenAlexWorks, getOverview, getProjects, getPublications } from "../lib/data";
import { copyToClipboard, formatCitations, matchScore, totalOutputs } from "../lib/utils";
import type { FacultyMember, OpenAlexWork, OverviewData, ProjectsBundle, Publication, ThesisGap } from "../types";

const CHECKLIST_ITEMS = [
  { key: "shortlist-3", label: "Shortlist at least 3 prospective JUST supervisors" },
  { key: "read-papers", label: "Read 2–3 recent papers from your top supervisor match" },
  { key: "check-lab", label: "Verify lab equipment, dataset & computing needs" },
  { key: "draft-email", label: "Customize and send initial supervision inquiry email" },
  { key: "prepare-proposal", label: "Finalize 1-page research brief before meeting" },
];

type PlannerTab = "matcher" | "shortlist" | "compare" | "brief";

function resolveTab(searchParams: URLSearchParams): PlannerTab {
  const t = searchParams.get("tab");
  if (t === "compare" || t === "brief" || t === "shortlist" || t === "matcher") return t;
  if (searchParams.get("match")) return "matcher";
  return "matcher";
}

export const PlannerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    shortlistUsernames,
    compareUsernames,
    savedPapers,
    savedGapIds,
    notes,
    briefTopic,
    checklist,
    toggleShortlist,
    isShortlisted,
    toggleCompare,
    isCompared,
    clearCompare,
    togglePaper,
    toggleGap,
    setNotes,
    setBriefTopic,
    toggleChecklist,
  } = usePlanner();

  const [tab, setTab] = useState<PlannerTab>(() => resolveTab(searchParams));
  const [matchQuery, setMatchQuery] = useState(searchParams.get("match") || "");
  const [deptFilter, setDeptFilter] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [matchSort, setMatchSort] = useState<"relevance" | "citations" | "outputs">("relevance");
  const [compareSearch, setCompareSearch] = useState("");
  const [compareToast, setCompareToast] = useState("");
  const [copiedBrief, setCopiedBrief] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [oaWorks, setOaWorks] = useState<OpenAlexWork[]>([]);
  const [gaps, setGaps] = useState<ThesisGap[]>([]);
  const [projects, setProjects] = useState<ProjectsBundle | null>(null);

  useEffect(() => {
    Promise.all([
      getOverview(),
      getFaculty(),
      getPublications(),
      getOpenAlexWorks(),
      getGaps(),
      getProjects(),
    ]).then(([o, f, p, w, g, pr]) => {
      setOverview(o);
      setFaculty(f);
      setPubs(p);
      setOaWorks(w);
      setGaps(g);
      setProjects(pr);
    });
  }, []);

  // FIX: Properly sync BOTH ?tab= and ?match= whenever URL query params change!
  useEffect(() => {
    const urlTab = searchParams.get("tab");
    const m = searchParams.get("match");
    if (urlTab === "compare" || urlTab === "brief" || urlTab === "shortlist" || urlTab === "matcher") {
      setTab(urlTab);
    } else if (m) {
      setTab("matcher");
    }
    if (m !== null) {
      setMatchQuery(m);
    }
  }, [searchParams]);

  const switchTab = (next: PlannerTab) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);
    setSearchParams(params, { replace: true });
  };

  const facultyMap = useMemo(() => new Map(faculty.map((f) => [f.username, f])), [faculty]);

  // Index each faculty member's publication titles & funded projects so Find Supervisor
  // accurately finds even professors who left their researchInterests blank on just.edu.bd!
  const facultyPubIndex = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of pubs) {
      if (p.teacherId) {
        const list = map.get(p.teacherId) ?? [];
        if (list.length < 30) {
          list.push(p.title);
          map.set(p.teacherId, list);
        }
      }
    }
    for (const pr of projects?.officialProjects ?? []) {
      if (pr.teacherId) {
        const list = map.get(pr.teacherId) ?? [];
        list.push(pr.title);
        map.set(pr.teacherId, list);
      }
    }
    return map;
  }, [pubs, projects]);

  const shortlistedFaculty = useMemo(
    () => shortlistUsernames.map((u) => facultyMap.get(u)).filter(Boolean) as FacultyMember[],
    [shortlistUsernames, facultyMap]
  );

  const comparedFaculty = useMemo(
    () => compareUsernames.map((u) => facultyMap.get(u)).filter(Boolean) as FacultyMember[],
    [compareUsernames, facultyMap]
  );

  const savedGaps = useMemo(
    () => gaps.filter((g) => savedGapIds.includes(g.id)),
    [gaps, savedGapIds]
  );

  // Full grounded Find Supervisor matcher across faculty + ALL 5,200+ papers + projects + labs + gaps
  const matchResults = useMemo(() => {
    const q = matchQuery.trim();
    const basePool = faculty.filter((f) => {
      if (deptFilter && f.deptSlug !== deptFilter) return false;
      if (activeOnly && f.studyLeave) return false;
      return true;
    });

    if (!q) {
      // Show top featured supervisors immediately instead of blank empty screen!
      const top = [...basePool]
        .sort((a, b) => (b.citations ?? -1) - (a.citations ?? -1) || totalOutputs(b) - totalOutputs(a))
        .slice(0, 9)
        .map((item) => ({ item, score: 0, terms: [] as string[], paperHits: 0 }));
      return { isDefault: true, matchedFaculty: top, matchedPapers: [], matchedGaps: [], matchedLabs: [] };
    }

    const matchedFaculty = basePool
      .map((f) => {
        const pubTitles = facultyPubIndex.get(f.id) ?? [];
        const res = matchScore(q, [
          f.researchInterests.join(" "),
          `${f.name} ${f.deptAbbr} ${f.deptName}`,
          pubTitles.join(" "),
          f.bio,
          f.qualification,
        ]);
        const paperHits = pubTitles.filter((t) => matchScore(q, [t]).score > 0).length;
        const citBoost = f.citations ? Math.min(3, Math.log10(f.citations + 1) * 0.75) : 0;
        const total = res.score > 0 ? res.score + Math.min(6, paperHits * 1.5) + citBoost : 0;
        return { item: f, score: total, terms: res.matchedTerms, paperHits };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => {
        if (matchSort === "citations") return (b.item.citations ?? -1) - (a.item.citations ?? -1) || b.score - a.score;
        if (matchSort === "outputs") return totalOutputs(b.item) - totalOutputs(a.item) || b.score - a.score;
        return b.score - a.score || (b.item.citations ?? -1) - (a.item.citations ?? -1);
      })
      .slice(0, 15);

    const matchedPapers = [
      ...oaWorks.map((w) => {
        const res = matchScore(q, [w.title, w.topics.join(" "), w.venue, w.abstract]);
        return {
          id: w.id,
          title: w.title,
          venue: w.venue,
          year: w.year,
          link: w.doi ? `https://doi.org/${w.doi}` : w.oaUrl,
          score: res.score,
          source: "OpenAlex" as const,
          cited: w.citedBy,
        };
      }),
      ...pubs.map((p) => {
        const res = matchScore(q, [p.title, p.venue, p.deptName, p.teacherName]);
        return {
          id: p.id,
          title: p.title,
          venue: p.venue,
          year: p.year,
          link: p.link,
          score: res.score,
          source: "JUST" as const,
          cited: null,
        };
      }),
    ]
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (b.cited || 0) - (a.cited || 0))
      .slice(0, 6);

    const matchedGaps = gaps
      .map((g) => ({ item: g, score: matchScore(q, [g.title, g.keywords.join(" "), g.domain, g.statement]).score }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const matchedLabs = (projects?.labs ?? [])
      .map((l) => ({ item: l, score: matchScore(q, [l.name, l.description, l.deptName, l.deptAbbr]).score }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    return { isDefault: false, matchedFaculty, matchedPapers, matchedGaps, matchedLabs };
  }, [matchQuery, deptFilter, activeOnly, matchSort, faculty, facultyPubIndex, pubs, oaWorks, gaps, projects]);

  // Inline supervisor picker for the Compare tab
  const comparePickerResults = useMemo(() => {
    const q = compareSearch.trim().toLowerCase();
    return faculty
      .filter((f) => {
        if (compareUsernames.includes(f.username)) return false;
        if (!q) return true;
        return `${f.name} ${f.deptAbbr} ${f.deptName} ${f.researchInterests.join(" ")}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (b.citations ?? -1) - (a.citations ?? -1) || totalOutputs(b) - totalOutputs(a))
      .slice(0, 6);
  }, [compareSearch, faculty, compareUsernames]);

  const handleToggleCompare = (username: string) => {
    const res = toggleCompare(username);
    if (res.limitReached) {
      setCompareToast("You can compare up to 4 supervisors at once. Remove one first.");
      setTimeout(() => setCompareToast(""), 3200);
    }
  };

  // Winner highlights for comparison table
  const compareLeaders = useMemo(() => {
    const maxOf = (fn: (f: FacultyMember) => number) => {
      const vals = comparedFaculty.map(fn);
      const m = Math.max(0, ...vals);
      return m > 0 ? m : -1;
    };
    return {
      citations: maxOf((f) => f.citations ?? 0),
      hIndex: maxOf((f) => f.hIndex ?? 0),
      i10Index: maxOf((f) => f.i10Index ?? 0),
      journals: maxOf((f) => f.journalCount),
      conferences: maxOf((f) => f.conferenceCount),
      projects: maxOf((f) => f.projectCount),
    };
  }, [comparedFaculty]);

  const compareChartData = useMemo(() => {
    return comparedFaculty.map((f) => ({
      name: f.name.replace(/^(Dr\.|Prof\.|Professor|Engr\.|Md\.)\s+/gi, "").split(/\s+/).slice(0, 2).join(" "),
      Journals: f.journalCount,
      Conferences: f.conferenceCount,
      Books: f.bookCount,
      Projects: f.projectCount,
      hIndex: f.hIndex ?? 0,
    }));
  }, [comparedFaculty]);

  const exportCompareCSV = () => {
    const headers = [
      "Name", "Department", "Designation", "Status", "Total Citations (OpenAlex)", "h-index",
      "i10-index", "OpenAlex Works", "Journals", "Conferences", "Books", "Funded Projects",
      "Patents", "Email", "Research Interests",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = comparedFaculty.map((f) => [
      f.name, `${f.deptAbbr} - ${f.deptName}`, f.designation, f.studyLeave ? "Study Leave" : "Active",
      f.citations ?? "N/A", f.hIndex ?? "N/A", f.i10Index ?? "N/A", f.oaWorksCount ?? "N/A",
      f.journalCount, f.conferenceCount, f.bookCount, f.projectCount, f.patentCount,
      f.email || "", f.researchInterests.join("; "),
    ].map(esc).join(","));
    const csv = [headers.map(esc).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "just-supervisor-comparison.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const briefText = useMemo(() => {
    const topic = briefTopic.trim() || savedGaps[0]?.title || matchQuery.trim() || "[Define your thesis topic]";
    const supLines = shortlistedFaculty.length
      ? shortlistedFaculty
          .map((s) => `- ${s.name} (${s.designation}, ${s.deptAbbr}) — Citations: ${formatCitations(s.citations)}, h-index: ${s.hIndex ?? "—"}, ${s.journalCount} journals, ${s.projectCount} funded projects${s.email ? ` | ${s.email}` : ""}`)
          .join("\n")
      : "- [No supervisors shortlisted yet — save faculty from Directory or Find Supervisor]";
    const paperLines = savedPapers.length
      ? savedPapers.map((p) => `- ${p.title} (${p.year ?? "n.d."}) ${p.venue ? `— ${p.venue}` : ""} ${p.doi ? `https://doi.org/${p.doi}` : ""}`).join("\n")
      : "- [No anchor papers saved yet]";
    const gapSection = savedGaps.length
      ? savedGaps.map((g) => `* ${g.title}\n  Statement: ${g.statement}\n  Suggested Methodology: ${g.methodology}`).join("\n\n")
      : "* [Optional: save an Open Thesis Gap from /gaps to ground your problem statement]";

    return `JUST RESEARCH BRIEF — Jashore University of Science and Technology
Generated: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}

PROPOSED TOPIC / DIRECTION
${topic}

TARGET JUST SUPERVISORS
${supLines}

GROUNDED THESIS GAP(S)
${gapSection}

ANCHOR LITERATURE (${savedPapers.length})
${paperLines}

STUDENT NOTES
${notes.trim() || "[Add your lab constraints, dataset plan, and timeline here.]"}

---
OUTREACH EMAIL TEMPLATE
Subject: Prospective Thesis Supervision Inquiry — ${topic.slice(0, 72)}

Dear ${shortlistedFaculty[0]?.name || "Professor"},

I am a student at Jashore University of Science and Technology interested in pursuing research on "${topic}". After reviewing your profile${shortlistedFaculty[0]?.researchInterests[0] ? ` and work in ${shortlistedFaculty[0].researchInterests[0]}` : ""}, I believe my goals align strongly with your group. I have prepared a short reading list and methodology outline and would greatly appreciate a brief meeting at your convenience.

Sincerely,
[Your Name] · [ID / Session / Department]`;
  }, [briefTopic, savedGaps, matchQuery, shortlistedFaculty, savedPapers, notes]);

  if (!faculty.length || !overview) return <LoadingState label="Preparing your JUST Research Planner…" />;

  const handleCopyBrief = async () => {
    const ok = await copyToClipboard(briefText);
    if (ok) {
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2400);
    }
  };

  return (
    <div className="pb-24">
      <PageHeader
        eyebrow="Interactive Workspace · Stored Locally in Your Browser"
        title="Find Supervisor, Compare & Brief"
        subtitle="Match your thesis idea across 378 JUST faculty, 5,000+ publications, and 105 labs; compare citations & outputs side-by-side (up to 4); and generate a grounded proposal brief."
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {compareToast && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
            {compareToast}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 no-print">
          {[
            { k: "matcher", label: "Find Supervisor", icon: Compass },
            { k: "compare", label: `Compare Table (${compareUsernames.length}/4)`, icon: GitCompareArrows },
            { k: "shortlist", label: `Shortlist (${shortlistUsernames.length + savedPapers.length + savedGapIds.length})`, icon: Bookmark },
            { k: "brief", label: "Grounded Research Brief", icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.k}
                type="button"
                onClick={() => switchTab(t.k as PlannerTab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === t.k
                    ? "bg-[#06468F] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-[#06468F]/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* FIND SUPERVISOR (SMART TOPIC MATCHER) */}
        {tab === "matcher" && (
          <div className="mt-6 space-y-6">
            <div className="card-surface rounded-2xl p-6">
              <h2 className="font-display text-lg font-extrabold text-[#0B1A2E]">
                Find the best JUST supervisor for your research idea
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Matches synonyms &amp; acronyms (AI, ML, NLP, AMR, solar, wastewater, fish, cancer) across faculty interests, bios, <strong>all {pubs.length.toLocaleString("en-US")} JUST publications</strong>, funded projects, 105 labs, and OpenAlex records.
              </p>

              <div className="mt-4 grid gap-3 md:grid-cols-12">
                <div className="relative md:col-span-6">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#06468F]" />
                  <input
                    value={matchQuery}
                    onChange={(e) => setMatchQuery(e.target.value)}
                    placeholder="Type topic, keyword, department, or supervisor name…"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#06468F] focus:bg-white"
                  />
                </div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#06468F] md:col-span-3"
                >
                  <option value="">All 38 Departments</option>
                  {overview.departments.map((d) => (
                    <option key={d.id} value={d.slug}>{d.abbr} — {d.name}</option>
                  ))}
                </select>
                <select
                  value={matchSort}
                  onChange={(e) => setMatchSort(e.target.value as typeof matchSort)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#06468F] md:col-span-3"
                >
                  <option value="relevance">Sort: Best Match</option>
                  <option value="citations">Sort: Highest Citations</option>
                  <option value="outputs">Sort: Most Publications</option>
                </select>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {["AI", "perovskite solar", "AMR", "wastewater dye", "aquaculture", "medicinal plant", "cancer", "food nutrition", "power grid"].map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setMatchQuery(ex)}
                      className={`rounded-full border px-2.5 py-1 font-medium transition ${
                        matchQuery.toLowerCase() === ex.toLowerCase()
                          ? "border-[#06468F] bg-[#06468F] text-white"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-[#06468F]/40 hover:text-[#06468F]"
                      }`}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={activeOnly}
                    onChange={(e) => setActiveOnly(e.target.checked)}
                    className="rounded border-slate-300 text-[#06468F]"
                  />
                  Active on campus only
                </label>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-3.5 lg:col-span-7">
                <h3 className="font-display text-base font-extrabold text-[#0B1A2E]">
                  {matchResults.isDefault
                    ? "Top Cited JUST Supervisors (Type a topic to rank matches)"
                    : `Matching JUST Supervisors (${matchResults.matchedFaculty.length})`}
                </h3>
                {matchResults.matchedFaculty.length === 0 ? (
                  <EmptyState
                    title="No direct supervisor match"
                    subtitle="Try a broader keyword like 'AI', 'solar', 'water', 'drug', 'microbiology', or clear the department filter."
                    action={
                      <button type="button" onClick={() => { setMatchQuery(""); setDeptFilter(""); setActiveOnly(false); }} className="rounded-lg bg-[#06468F] px-4 py-2 text-xs font-semibold text-white">
                        Reset Search
                      </button>
                    }
                  />
                ) : (
                  matchResults.matchedFaculty.map(({ item: f, terms, paperHits }) => (
                    <article key={f.id} className="card-surface card-surface-hover rounded-2xl p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <Link to={`/faculty/${f.username}`} className="flex items-start gap-3 min-w-0 flex-1">
                          <FacultyAvatar name={f.name} src={f.image} size="md" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-[#06468F]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#06468F]">{f.deptAbbr}</span>
                              {f.studyLeave && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Study Leave</span>}
                            </div>
                            <div className="mt-0.5 font-display text-sm font-bold text-[#0B1A2E] hover:text-[#06468F]">
                              {f.name}
                            </div>
                            <div className="text-xs text-slate-500">{f.designation}</div>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px]">
                              <span className="rounded bg-[#EDF5FD] px-2 py-0.5 font-mono font-bold text-[#06468F]">
                                {formatCitations(f.citations)} citations
                              </span>
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
                                h={f.hIndex != null ? f.hIndex : "—"}
                              </span>
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
                                {f.journalCount} J · {f.projectCount} Proj
                              </span>
                              {paperHits > 0 && (
                                <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                  {paperHits} matching papers
                                </span>
                              )}
                            </div>
                            {terms.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {terms.map((t) => (
                                  <span key={t} className="rounded bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 ring-1 ring-slate-200">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </Link>
                        <div className="flex shrink-0 gap-1.5 sm:flex-col">
                          <button
                            type="button"
                            onClick={() => toggleShortlist(f.username)}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${
                              isShortlisted(f.username)
                                ? "border-[#06468F] bg-[#06468F] text-white"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#06468F]/40"
                            }`}
                          >
                            {isShortlisted(f.username) ? <BookmarkCheck className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                            {isShortlisted(f.username) ? "Saved" : "Shortlist"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleCompare(f.username)}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${
                              isCompared(f.username)
                                ? "border-[#045CA6] bg-[#EDF5FD] text-[#06468F]"
                                : "border-slate-200 bg-white text-slate-600 hover:border-[#06468F]/40"
                            }`}
                          >
                            <GitCompareArrows className="h-3 w-3" />
                            {isCompared(f.username) ? "In Compare" : "Compare"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>

              <div className="space-y-5 lg:col-span-5">
                {matchResults.matchedGaps.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#0B1A2E]">
                      <Sparkles className="h-4 w-4 text-[#045CA6]" /> Related Thesis Gaps
                    </h3>
                    <div className="mt-2 space-y-2">
                      {matchResults.matchedGaps.map(({ item: g }) => (
                        <Link key={g.id} to={`/gaps?focus=${g.id}`} className="card-surface block rounded-xl p-3 text-xs hover:border-[#06468F]/40">
                          <div className="font-bold text-[#0B1A2E]">{g.title}</div>
                          <div className="mt-0.5 text-[11px] text-[#06468F]">{g.domain} · {g.level}</div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {matchResults.matchedPapers.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#0B1A2E]">
                      Related JUST Literature
                    </h3>
                    <div className="mt-2 space-y-2">
                      {matchResults.matchedPapers.map((p) => (
                        <div key={p.id} className="card-surface rounded-xl p-3 text-xs">
                          <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                            <span className="font-bold text-[#06468F]">{p.source} · {p.year ?? ""}</span>
                            {p.cited != null && <span className="font-mono">{p.cited} cit.</span>}
                          </div>
                          {p.link ? (
                            <a href={p.link} target="_blank" rel="noreferrer" className="mt-1 block font-semibold text-[#0B1A2E] hover:text-[#06468F] hover:underline">
                              {p.title}
                            </a>
                          ) : (
                            <div className="mt-1 font-semibold text-[#0B1A2E]">{p.title}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {matchResults.matchedLabs.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#0B1A2E]">Matching Labs</h3>
                    <div className="mt-2 space-y-2">
                      {matchResults.matchedLabs.map(({ item: l }) => (
                        <div key={l.id} className="card-surface rounded-xl p-3 text-xs">
                          <div className="font-bold text-[#0B1A2E]">{l.name}</div>
                          <div className="text-slate-500">{l.deptAbbr} {l.location ? `· ${l.location}` : ""}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {matchResults.isDefault && (
                  <div className="card-surface rounded-2xl p-5 text-xs leading-relaxed text-slate-600">
                    <h3 className="font-display text-sm font-bold text-[#0B1A2E]">How matching works</h3>
                    <ul className="mt-2.5 space-y-1.5 list-disc pl-4">
                      <li>Searches interests, bios, qualifications, and <strong>all {pubs.length.toLocaleString("en-US")} scraped JUST papers &amp; funded projects</strong>.</li>
                      <li>Expands common acronyms &amp; synonyms (<code className="text-[11px]">AI</code>, <code className="text-[11px]">ML</code>, <code className="text-[11px]">NLP</code>, <code className="text-[11px]">AMR</code>, <code className="text-[11px]">solar</code>, <code className="text-[11px]">wastewater</code>).</li>
                      <li>Ranks using verified OpenAlex citation impact as a gentle tie-breaker.</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SIDE-BY-SIDE COMPARE TABLE (UPGRADED WITH CITATIONS + PICKER + CHART + CSV) */}
        {tab === "compare" && (
          <div className="mt-6 space-y-6">
            {/* Inline Quick Picker — add or swap up to 4 supervisors directly here! */}
            <div className="card-surface rounded-2xl p-5 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-extrabold text-[#0B1A2E]">
                    Add Supervisors to Compare ({compareUsernames.length}/4)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Search any JUST professor below to add them side-by-side with citations, h-index, journals, and projects.
                  </p>
                </div>
                {comparedFaculty.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={exportCompareCSV}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
                    >
                      <Download className="h-3.5 w-3.5" /> Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={clearCompare}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    >
                      Clear All
                    </button>
                  </div>
                )}
              </div>

              <div className="relative mt-3 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={compareSearch}
                  onChange={(e) => setCompareSearch(e.target.value)}
                  placeholder="Search faculty name, dept (CSE, PME, FMB), or topic…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#06468F] focus:bg-white"
                />
              </div>

              {compareUsernames.length < 4 && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {comparePickerResults.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleToggleCompare(f.username)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left transition hover:border-[#06468F]/45 hover:bg-[#EDF5FD]/70"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FacultyAvatar name={f.name} src={f.image} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#0B1A2E]">{f.name}</div>
                          <div className="truncate text-[10.5px] text-slate-500">
                            {f.deptAbbr} · {formatCitations(f.citations)} cit.
                          </div>
                        </div>
                      </div>
                      <Plus className="h-4 w-4 shrink-0 text-[#06468F]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {comparedFaculty.length === 0 ? (
              <EmptyState
                title="Select 2 to 4 supervisors above to compare"
                subtitle="Pick professors directly from the quick picker above, or click 'Compare' anywhere in the Faculty Directory or Find Supervisor tool."
              />
            ) : (
              <>
                {/* Visual Comparison Chart */}
                {comparedFaculty.length >= 2 && (
                  <div className="card-surface rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B1A2E]">
                      Side-by-Side Research Output Comparison
                    </h3>
                    <p className="text-xs text-slate-500">Journals, Conferences, Books, Funded Projects, and OpenAlex h-index</p>
                    <div className="mt-4 h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={compareChartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155" }} />
                          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                          <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="Journals" fill="#06468F" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                          <Bar dataKey="Conferences" fill="#4CA9F0" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                          <Bar dataKey="hIndex" name="h-index" fill="#10B981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                          <Bar dataKey="Projects" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Detailed Side-by-Side Matrix */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <table className="min-w-full divide-y divide-slate-200 text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="sticky left-0 z-10 w-44 bg-slate-50 px-4 py-4 text-left font-bold uppercase tracking-wider text-slate-500">
                          Metric
                        </th>
                        {comparedFaculty.map((f) => (
                          <th key={f.id} className="min-w-[230px] px-4 py-4 text-left align-top">
                            <div className="flex items-start justify-between gap-2">
                              <Link to={`/faculty/${f.username}`} className="flex items-center gap-2.5">
                                <FacultyAvatar name={f.name} src={f.image} size="sm" />
                                <span className="font-display text-sm font-bold text-[#0B1A2E] hover:text-[#06468F]">
                                  {f.name}
                                </span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => toggleCompare(f.username)}
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                aria-label="Remove from compare"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        {
                          label: "Total Citations (OpenAlex)",
                          highlight: true,
                          render: (f: FacultyMember) => (
                            <div className="flex items-center gap-1.5">
                              <strong className="font-mono text-base text-[#06468F]">
                                {formatCitations(f.citations)}
                              </strong>
                              {comparedFaculty.length >= 2 && f.citations === compareLeaders.citations && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                                  <Trophy className="h-2.5 w-2.5" /> Highest
                                </span>
                              )}
                            </div>
                          ),
                        },
                        {
                          label: "h-index",
                          render: (f: FacultyMember) => (
                            <span className="font-mono font-bold text-sm text-[#0B1A2E]">
                              {f.hIndex != null ? f.hIndex : "—"}
                              {comparedFaculty.length >= 2 && f.hIndex === compareLeaders.hIndex && (
                                <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">Top</span>
                              )}
                            </span>
                          ),
                        },
                        {
                          label: "i10-index",
                          render: (f: FacultyMember) => <span className="font-mono">{f.i10Index != null ? f.i10Index : "—"}</span>,
                        },
                        {
                          label: "OpenAlex Works",
                          render: (f: FacultyMember) => <span className="font-mono">{f.oaWorksCount != null ? f.oaWorksCount : "—"}</span>,
                        },
                        {
                          label: "Department",
                          render: (f: FacultyMember) => `${f.deptAbbr} — ${f.deptName}`,
                        },
                        {
                          label: "Designation",
                          render: (f: FacultyMember) => f.designation,
                        },
                        {
                          label: "Status",
                          render: (f: FacultyMember) => (
                            <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${f.studyLeave ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
                              {f.studyLeave ? "Study Leave" : "Active on Campus"}
                            </span>
                          ),
                        },
                        {
                          label: "Journal Articles",
                          render: (f: FacultyMember) => (
                            <span className="font-mono font-bold text-[#06468F]">
                              {f.journalCount}
                              {comparedFaculty.length >= 2 && f.journalCount === compareLeaders.journals && (
                                <span className="ml-1.5 rounded bg-[#EDF5FD] px-1.5 py-0.5 text-[10px] font-bold text-[#06468F]">Top</span>
                              )}
                            </span>
                          ),
                        },
                        {
                          label: "Conference Papers",
                          render: (f: FacultyMember) => <span className="font-mono">{f.conferenceCount}</span>,
                        },
                        {
                          label: "Books / Chapters",
                          render: (f: FacultyMember) => <span className="font-mono">{f.bookCount}</span>,
                        },
                        {
                          label: "Funded Projects",
                          render: (f: FacultyMember) => (
                            <span className="font-mono font-bold">
                              {f.projectCount}
                              {comparedFaculty.length >= 2 && f.projectCount === compareLeaders.projects && (
                                <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">Top</span>
                              )}
                            </span>
                          ),
                        },
                        {
                          label: "Patents",
                          render: (f: FacultyMember) => <span className="font-mono">{f.patentCount}</span>,
                        },
                        {
                          label: "Research Interests",
                          render: (f: FacultyMember) => f.researchInterests.slice(0, 6).join(", ") || "Not listed",
                        },
                        {
                          label: "Qualification",
                          render: (f: FacultyMember) => f.qualification || "Not listed",
                        },
                        {
                          label: "Office Email",
                          render: (f: FacultyMember) => f.email ? <a href={`mailto:${f.email}`} className="text-[#06468F] hover:underline break-all">{f.email}</a> : "—",
                        },
                        {
                          label: "Profiles",
                          render: (f: FacultyMember) => (
                            <div className="flex flex-wrap gap-1.5">
                              {f.openAlexId && (
                                <a href={`https://openalex.org/authors/${f.openAlexId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 rounded bg-[#EDF5FD] px-2 py-0.5 text-[10.5px] font-semibold text-[#06468F]">
                                  OpenAlex <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                              {f.links.scholar && (
                                <a href={f.links.scholar} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700">
                                  Scholar <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                              {f.orcid && (
                                <a href={f.orcid} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                                  ORCID <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                            </div>
                          ),
                        },
                      ].map((row) => (
                        <tr key={row.label} className={row.highlight ? "bg-[#EDF5FD]/45" : ""}>
                          <td className={`sticky left-0 z-10 px-4 py-3 font-bold text-slate-700 ${row.highlight ? "bg-[#EDF5FD]" : "bg-slate-50/90"}`}>
                            {row.label}
                          </td>
                          {comparedFaculty.map((f) => (
                            <td key={f.id} className="px-4 py-3 align-top leading-relaxed text-slate-700">
                              {row.render(f)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* SHORTLIST & CHECKLIST */}
        {tab === "shortlist" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div className="card-surface rounded-2xl p-5">
                <h2 className="font-display text-base font-bold text-[#0B1A2E]">
                  Shortlisted Supervisors ({shortlistedFaculty.length})
                </h2>
                {shortlistedFaculty.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No supervisors saved yet. Visit <Link to="/faculty" className="font-semibold text-[#06468F] hover:underline">Faculty Directory</Link> or <button type="button" onClick={() => switchTab("matcher")} className="font-semibold text-[#06468F] hover:underline">Find Supervisor</button>.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {shortlistedFaculty.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <Link to={`/faculty/${s.username}`} className="flex items-center gap-3 min-w-0">
                          <FacultyAvatar name={s.name} src={s.image} size="sm" />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-[#0B1A2E]">{s.name}</div>
                            <div className="text-xs text-slate-500">
                              {s.deptAbbr} · {formatCitations(s.citations)} cit. · h={s.hIndex ?? "—"} · {s.journalCount} J
                            </div>
                          </div>
                        </Link>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleCompare(s.username)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
                          >
                            {isCompared(s.username) ? "In Compare" : "+ Compare"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleShortlist(s.username)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove supervisor"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-surface rounded-2xl p-5">
                <h2 className="font-display text-base font-bold text-[#0B1A2E]">Saved Papers ({savedPapers.length})</h2>
                {savedPapers.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No papers saved yet. Browse <Link to="/papers" className="font-semibold text-[#06468F] hover:underline">Indexed Papers</Link>.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {savedPapers.map((p) => (
                      <div key={p.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                        <div>
                          <div className="font-semibold text-[#0B1A2E]">{p.title}</div>
                          <div className="mt-0.5 text-slate-500">{p.year ?? ""} {p.venue ? `· ${p.venue}` : ""}</div>
                        </div>
                        <button type="button" onClick={() => togglePaper(p)} className="rounded-lg p-1 text-slate-400 hover:text-rose-600">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-surface rounded-2xl p-5">
                <h2 className="font-display text-base font-bold text-[#0B1A2E]">Saved Thesis Gaps ({savedGaps.length})</h2>
                {savedGaps.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    Save any direction from <Link to="/gaps" className="font-semibold text-[#06468F] hover:underline">Open Thesis Gaps</Link>.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {savedGaps.map((g) => (
                      <div key={g.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                        <div>
                          <Link to={`/gaps?focus=${g.id}`} className="font-bold text-[#0B1A2E] hover:text-[#06468F]">{g.title}</Link>
                          <div className="text-slate-500">{g.domain} · {g.level}</div>
                        </div>
                        <button type="button" onClick={() => toggleGap(g.id)} className="rounded-lg p-1 text-slate-400 hover:text-rose-600">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-5 lg:col-span-4">
              <div className="card-surface rounded-2xl p-5">
                <h2 className="font-display text-sm font-bold text-[#0B1A2E]">Thesis Outreach Checklist</h2>
                <div className="mt-3 space-y-2.5">
                  {CHECKLIST_ITEMS.map((ci) => (
                    <label key={ci.key} className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                      <input type="checkbox" checked={Boolean(checklist[ci.key])} onChange={() => toggleChecklist(ci.key)} className="mt-0.5 rounded border-slate-300 text-[#06468F]" />
                      <span className={checklist[ci.key] ? "line-through text-slate-400" : ""}>{ci.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="card-surface rounded-2xl p-5">
                <h2 className="font-display text-sm font-bold text-[#0B1A2E]">Personal Notes</h2>
                <textarea
                  rows={6}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Meeting dates, dataset links, lab questions…"
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-[#06468F] focus:bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* GROUNDED RESEARCH BRIEF */}
        {tab === "brief" && (
          <div className="mt-6 space-y-4">
            <div className="card-surface rounded-2xl p-5 no-print">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Proposed Thesis / Research Title
              </label>
              <input
                value={briefTopic}
                onChange={(e) => setBriefTopic(e.target.value)}
                placeholder="e.g. Explainable Lightweight CNN for Skin Lesion Triage at District Hospitals"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#06468F] focus:bg-white"
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#06468F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#053875]"
                >
                  {copiedBrief ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedBrief ? "Brief & Email Copied!" : "Copy Brief + Email Template"}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" /> Print / Save PDF
                </button>
              </div>
            </div>

            <div className="card-surface print-only-full rounded-2xl p-6 sm:p-8">
              <div className="just-stripe mb-4 h-1.5 w-full rounded-full" />
              <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800">
                {briefText}
              </pre>
            </div>
          </div>
        )}
      </div>

      {tab === "matcher" && <FloatingCompareBar faculty={faculty} />}
    </div>
  );
};
