import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Database,
  ExternalLink,
  FlaskConical,
  GitCompareArrows,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Search,
  Sparkles,
  Target,
  Wrench,
  X,
} from "lucide-react";
import { FloatingCompareBar } from "../components/FloatingCompareBar";
import { EmptyState, ErrorState, FacultyAvatar, LoadingState, PageHeader } from "../components/SharedUI";
import { usePlanner } from "../context/PlannerContext";
import { getFaculty, getGaps } from "../lib/data";
import { formatCitations } from "../lib/utils";
import type { FacultyMember, ThesisGap } from "../types";

export const GapsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const focusId = searchParams.get("focus");
  const { isGapSaved, toggleGap, setBriefTopic, isCompared, toggleCompare } = usePlanner();

  const [gaps, setGaps] = useState<ThesisGap[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(focusId ? [focusId] : []));

  useEffect(() => {
    Promise.all([getGaps(), getFaculty()])
      .then(([g, f]) => {
        setGaps(g);
        setFaculty(f);
        if (focusId) {
          setExpandedIds(new Set([focusId]));
        } else if (g.length) {
          setExpandedIds(new Set([g[0].id]));
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load thesis gaps"));
  }, [focusId]);

  const faculties = useMemo(() => Array.from(new Set(gaps.map((g) => g.facultyName))), [gaps]);
  const studyTypes = useMemo(
    () => ["Computational", "Wet Lab", "Field", "Hybrid"],
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return gaps.filter((g) => {
      if (facultyFilter && g.facultyName !== facultyFilter) return false;
      if (levelFilter && !g.level.includes(levelFilter)) return false;
      if (typeFilter && !g.studyType.toLowerCase().includes(typeFilter.toLowerCase())) return false;
      if (q) {
        const blob = `${g.title} ${g.domain} ${g.statement} ${g.deptAbbrs.join(" ")} ${g.researchQuestions.join(" ")} ${g.sampleTitles.join(" ")} ${g.toolsAndDatasets.join(" ")}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [gaps, query, facultyFilter, levelFilter, typeFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(filtered.map((g) => g.id)));
  const collapseAll = () => setExpandedIds(new Set());

  if (error) return <ErrorState message={error} />;
  if (!gaps.length) return <LoadingState label="Loading detailed JUST thesis gap blueprints…" />;

  const uniqueSups = new Set(gaps.flatMap((g) => g.supervisors.map((s) => s.username))).size;
  const totalRQs = gaps.reduce((sum, g) => sum + g.researchQuestions.length, 0);
  const hasFilters = Boolean(query || facultyFilter || levelFilter || typeFilter);

  return (
    <div className="pb-24">
      <PageHeader
        eyebrow="Research Discovery · Complete Thesis Blueprints"
        title="Open Research & Thesis Gaps"
        subtitle="16 clearly structured undergraduate, M.Sc., DVM, and Ph.D. thesis blueprints spanning all 8 JUST faculties — each with concrete research questions, sample titles, step-by-step methodology, tools, datasets, matching labs, and verified supervisors."
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Thesis Blueprints", val: gaps.length, sub: "Curated open directions" },
            { label: "Faculties Covered", val: faculties.length, sub: "All academic wings at JUST" },
            { label: "Research Questions", val: totalRQs, sub: "Ready-to-test thesis RQs" },
            { label: "Matched Supervisors", val: uniqueSups, sub: "Real JUST faculty profiles" },
          ].map((k) => (
            <div key={k.label} className="card-surface rounded-2xl px-4 py-3.5">
              <div className="font-display text-2xl font-extrabold text-[#06468F]">{k.val}</div>
              <div className="text-xs font-bold text-[#0B1A2E]">{k.label}</div>
              <div className="text-[11px] text-slate-500">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Transparency note */}
        <div className="mt-4 rounded-2xl border border-[#4CA9F0]/35 bg-[#EDF5FD]/80 px-4 py-3 text-xs leading-relaxed text-slate-700">
          <strong className="text-[#06468F]">How to use these gaps:</strong> Each gap is an editorial thesis blueprint grounded in <em>real</em> JUST faculty profiles, OpenAlex citation data, campus labs, and anchor literature. Pick one that fits your timeline and skills, review the starter checklist, shortlist 2–3 matching supervisors, and confirm lab/funding availability directly before finalizing your proposal.
        </div>

        {/* Search & Filters */}
        <div className="card-surface mt-5 rounded-2xl p-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search gap, dept (CSE, MB, PHY), tool…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#06468F] focus:bg-white"
              />
            </div>

            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#06468F] md:col-span-3"
              aria-label="Filter by faculty"
            >
              <option value="">All Faculties ({faculties.length})</option>
              {faculties.map((f) => (
                <option key={f} value={f}>{f.replace("Faculty of ", "")}</option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#06468F] md:col-span-2"
              aria-label="Filter by degree level"
            >
              <option value="">All Levels</option>
              <option value="B.Sc.">B.Sc. / Undergrad</option>
              <option value="B.Pharm.">B.Pharm.</option>
              <option value="BPT">BPT</option>
              <option value="BBA">BBA / MBA</option>
              <option value="B.A.">B.A. / M.A.</option>
              <option value="DVM">DVM</option>
              <option value="M.Sc.">M.Sc.</option>
              <option value="Ph.D.">Ph.D.</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#06468F] md:col-span-3"
              aria-label="Filter by study method"
            >
              <option value="">All Study Methods</option>
              {studyTypes.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <span>
                Showing <strong className="text-[#0B1A2E]">{filtered.length}</strong> of {gaps.length} thesis gaps
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => { setQuery(""); setFacultyFilter(""); setLevelFilter(""); setTypeFilter(""); }}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-3 w-3" /> Reset
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Collapse All
              </button>
            </div>
          </div>
        </div>

        {/* Thesis Gap Cards */}
        <div className="mt-5 space-y-5">
          {filtered.length === 0 ? (
            <EmptyState
              title="No thesis gaps match those filters"
              subtitle="Try clearing a filter or searching a broader keyword like 'AI', 'water', 'health', or 'textile'."
            />
          ) : (
            filtered.map((g, index) => {
              const isOpen = expandedIds.has(g.id);
              const saved = isGapSaved(g.id);
              return (
                <article
                  key={g.id}
                  id={g.id}
                  className={`card-surface overflow-hidden rounded-2xl transition ${
                    isOpen ? "ring-1 ring-[#06468F]/30 shadow-md" : "card-surface-hover"
                  }`}
                >
                  <div className="just-stripe h-1 w-full opacity-75" />
                  <div className="p-5 sm:p-6">
                    {/* Clear Scannable Header */}
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="max-w-4xl">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-md bg-[#0B1A2E] px-2 py-0.5 font-mono font-bold text-white">
                            GAP {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#06468F]/10 px-2.5 py-0.5 font-bold text-[#06468F]">
                            <Sparkles className="h-3 w-3" /> {g.domain}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
                            {g.studyType}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                            {g.level}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">
                            <Clock className="h-3 w-3" /> {g.timeline}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                            {g.difficulty}
                          </span>
                        </div>

                        <h2 className="mt-3 font-display text-lg font-extrabold leading-snug text-[#0B1A2E] sm:text-xl">
                          {g.title}
                        </h2>

                        {/* Always-visible clear gap statement */}
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">
                          <strong className="text-[#06468F]">The Gap:</strong> {g.statement}
                        </p>

                        {/* Always-visible Key Question + Departments */}
                        {!isOpen && g.researchQuestions[0] && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs text-slate-700">
                            <span className="font-bold text-[#045CA6]">Key Research Question:</span>{" "}
                            {g.researchQuestions[0]}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-slate-400">Departments:</span>
                          {g.deptAbbrs.map((d) => (
                            <Link
                              key={d}
                              to={`/departments/${d.toLowerCase()}`}
                              className="rounded bg-[#EDF5FD] px-2 py-0.5 text-[11px] font-bold text-[#045CA6] hover:underline"
                            >
                              {d}
                            </Link>
                          ))}
                          {!isOpen && g.supervisors.length > 0 && (
                            <div className="ml-auto flex items-center gap-2">
                              <div className="flex -space-x-2">
                                {g.supervisors.slice(0, 4).map((s) => (
                                  <div key={s.username} title={`${s.name} (${s.deptAbbr})`}>
                                    <FacultyAvatar name={s.name} src={s.image} size="sm" />
                                  </div>
                                ))}
                              </div>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {g.supervisors.length} JUST supervisors
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch lg:min-w-[164px]">
                        <button
                          type="button"
                          onClick={() => toggleExpand(g.id)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                            isOpen
                              ? "border border-slate-200 bg-slate-100 text-[#0B1A2E]"
                              : "bg-[#06468F] text-white hover:bg-[#053875]"
                          }`}
                        >
                          {isOpen ? "Hide Blueprint" : "Full Blueprint"}
                          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleGap(g.id)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                            saved
                              ? "border-[#06468F] bg-[#EDF5FD] text-[#06468F]"
                              : "border-slate-200 bg-white text-slate-700 hover:border-[#06468F]/40"
                          }`}
                        >
                          {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                          {saved ? "Saved Gap" : "Save Gap"}
                        </button>
                      </div>
                    </div>

                    {/* FULL DETAILED THESIS BLUEPRINT */}
                    {isOpen && (
                      <div className="mt-6 grid gap-6 border-t border-slate-200 pt-6 lg:grid-cols-12">
                        {/* Left 7 columns: Clear academic blueprint */}
                        <div className="space-y-5 lg:col-span-7">
                          {/* Why it matters */}
                          <div className="rounded-xl border border-[#4CA9F0]/35 bg-[#EDF5FD]/60 p-4">
                            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#06468F]">
                              <Target className="h-3.5 w-3.5" /> Why This Matters (Local &amp; Global Impact)
                            </h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{g.whyMatters}</p>
                          </div>

                          {/* Research Questions */}
                          <div>
                            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1A2E]">
                              <HelpCircle className="h-3.5 w-3.5 text-[#06468F]" /> Specific Research Questions You Can Test
                            </h3>
                            <ol className="mt-2.5 space-y-2">
                              {g.researchQuestions.map((rq, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700"
                                >
                                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#06468F]/10 font-mono text-[10px] font-bold text-[#06468F]">
                                    Q{i + 1}
                                  </span>
                                  <span>{rq}</span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Concrete Sample Thesis Titles */}
                          <div>
                            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1A2E]">
                              <Lightbulb className="h-3.5 w-3.5 text-amber-600" /> Sample Ready-to-Adapt Thesis Titles
                            </h3>
                            <ul className="mt-2.5 space-y-2">
                              {g.sampleTitles.map((title, i) => (
                                <li
                                  key={i}
                                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold leading-snug text-[#0B1A2E]"
                                >
                                  <span>{title}</span>
                                  <Link
                                    to={`/planner?tab=brief&gap=${g.id}`}
                                    onClick={() => {
                                      if (!saved) toggleGap(g.id);
                                      setBriefTopic(title);
                                    }}
                                    className="shrink-0 rounded-md bg-white px-2 py-1 text-[10.5px] font-bold text-[#06468F] ring-1 ring-slate-200 hover:bg-[#EDF5FD]"
                                  >
                                    Use Title →
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Step-by-Step Methodology */}
                          <div>
                            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1A2E]">
                              <ListChecks className="h-3.5 w-3.5 text-[#045CA6]" /> Step-by-Step Methodology Roadmap
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{g.methodology}</p>
                            <ol className="mt-2.5 grid gap-2 sm:grid-cols-2">
                              {g.methodSteps.map((step, i) => (
                                <li
                                  key={i}
                                  className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700"
                                >
                                  <span className="font-mono text-[10.5px] font-bold uppercase text-[#06468F]">
                                    Step {i + 1}
                                  </span>
                                  <p className="mt-0.5">{step}</p>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Tools, Datasets & Outcomes */}
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                              <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                <Wrench className="h-3.5 w-3.5 text-[#06468F]" /> Tools, Software &amp; Lab Tech
                              </h4>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {g.toolsAndDatasets.map((tool) => (
                                  <span key={tool} className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                    {tool}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                              <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                <Database className="h-3.5 w-3.5 text-[#045CA6]" /> Suggested Data Sources
                              </h4>
                              <ul className="mt-2 space-y-1 text-[11px] text-slate-700 list-disc pl-4">
                                {g.datasets.map((ds) => (
                                  <li key={ds}>{ds}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                              <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                                Expected Thesis Outcomes
                              </h4>
                              <ul className="mt-2 space-y-1.5 text-xs text-emerald-950">
                                {g.expectedOutcomes.map((eo) => (
                                  <li key={eo} className="flex items-start gap-1.5">
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                    <span>{eo}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                              <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                                First-Month Prep Checklist
                              </h4>
                              <ul className="mt-2 space-y-1.5 text-xs text-amber-950 list-disc pl-4">
                                {g.starterChecklist.map((sc) => (
                                  <li key={sc}>{sc}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2.5 pt-1">
                            <Link
                              to={`/planner?tab=brief&gap=${g.id}`}
                              onClick={() => {
                                if (!saved) toggleGap(g.id);
                                setBriefTopic(g.title);
                              }}
                              className="inline-flex items-center gap-2 rounded-xl bg-[#06468F] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#053875]"
                            >
                              <Compass className="h-4 w-4" /> Build Research Brief &amp; Email
                            </Link>
                            <Link
                              to={`/planner?tab=matcher&match=${encodeURIComponent(g.keywords[0] || g.domain)}`}
                              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0B1A2E] hover:border-[#06468F]/40 hover:text-[#06468F]"
                            >
                              Find More Supervisors →
                            </Link>
                          </div>
                        </div>

                        {/* Right 5 columns: Verified JUST Supervisors + Labs + Anchor Literature */}
                        <div className="space-y-5 lg:col-span-5">
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              Matching JUST Supervisors ({g.supervisors.length})
                            </h3>
                            <div className="mt-2.5 space-y-2">
                              {g.supervisors.map((s) => {
                                const cmp = isCompared(s.username);
                                return (
                                  <div
                                    key={s.username}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-[#06468F]/40"
                                  >
                                    <Link to={`/faculty/${s.username}`} className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <FacultyAvatar name={s.name} src={s.image} size="sm" />
                                      <div className="min-w-0">
                                        <div className="truncate text-xs font-bold text-[#0B1A2E] hover:text-[#06468F]">
                                          {s.name}
                                        </div>
                                        <div className="truncate text-[10.5px] text-slate-500">
                                          {s.deptAbbr} · {s.designation}
                                          {s.studyLeave ? " (Study Leave)" : ""}
                                        </div>
                                        <div className="mt-0.5 flex flex-wrap gap-1.5 font-mono text-[10px]">
                                          <span className="font-bold text-[#06468F]">
                                            {formatCitations(s.citations)} cit.
                                          </span>
                                          {s.hIndex != null && <span className="text-slate-500">h={s.hIndex}</span>}
                                          <span className="text-slate-400">{s.journalCount} J</span>
                                        </div>
                                      </div>
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => toggleCompare(s.username)}
                                      className={`shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition ${
                                        cmp
                                          ? "border-[#045CA6] bg-[#EDF5FD] text-[#06468F]"
                                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-[#06468F]/40"
                                      }`}
                                      title="Add to side-by-side comparison"
                                    >
                                      <GitCompareArrows className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {g.matchingLabs?.length > 0 && (
                            <div>
                              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                <FlaskConical className="h-3.5 w-3.5 text-[#06468F]" /> Relevant JUST Laboratories
                              </h3>
                              <div className="mt-2 space-y-2">
                                {g.matchingLabs.map((lab, i) => (
                                  <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-[#0B1A2E]">{lab.name}</span>
                                      {lab.deptAbbr && (
                                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#06468F] ring-1 ring-slate-200">
                                          {lab.deptAbbr}
                                        </span>
                                      )}
                                    </div>
                                    {lab.location && <p className="mt-0.5 text-[11px] text-slate-500">{lab.location}</p>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {g.relatedPapers.length > 0 && (
                            <div>
                              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Anchor JUST Literature ({g.relatedPapers.length})
                              </h3>
                              <ul className="mt-2 space-y-2">
                                {g.relatedPapers.map((rp, idx) => (
                                  <li key={idx} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500">
                                      <span className="truncate font-semibold text-[#06468F]">
                                        {rp.year ?? ""} {rp.venue ? `· ${rp.venue}` : ""}
                                      </span>
                                      {rp.citedBy != null && (
                                        <span className="shrink-0 font-mono font-bold text-slate-700">
                                          {rp.citedBy} cit.
                                        </span>
                                      )}
                                    </div>
                                    {rp.link ? (
                                      <a
                                        href={rp.link}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-1 inline-flex items-start gap-1 font-semibold leading-snug text-[#0B1A2E] hover:text-[#06468F] hover:underline"
                                      >
                                        <span>{rp.title}</span>
                                        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                                      </a>
                                    ) : (
                                      <p className="mt-1 font-semibold leading-snug text-[#0B1A2E]">{rp.title}</p>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      <FloatingCompareBar faculty={faculty} />
    </div>
  );
};
