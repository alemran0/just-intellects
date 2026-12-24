import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  GitCompareArrows,
  Grid2x2,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { FloatingCompareBar } from "../components/FloatingCompareBar";
import { EmptyState, ErrorState, FacultyAvatar, LoadingState, PageHeader } from "../components/SharedUI";
import { usePlanner } from "../context/PlannerContext";
import { getFaculty, getOverview } from "../lib/data";
import { formatCitations, normalizeDesignation, rankScore, totalOutputs } from "../lib/utils";
import type { FacultyMember, OverviewData } from "../types";

export const FacultyPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isShortlisted, toggleShortlist, isCompared, toggleCompare, compareUsernames } = usePlanner();

  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [facultyFilter, setFacultyFilter] = useState(searchParams.get("faculty") || "");
  const [deptFilter, setDeptFilter] = useState(searchParams.get("dept") || "");
  const [rankFilter, setRankFilter] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"citations" | "hindex" | "outputs" | "journals" | "projects" | "rank" | "name">("citations");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [compareToast, setCompareToast] = useState("");
  const [limit, setLimit] = useState(36);

  useEffect(() => {
    Promise.all([getFaculty(), getOverview()])
      .then(([f, o]) => {
        setFaculty(f);
        setOverview(o);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load faculty"));
  }, []);

  useEffect(() => {
    setLimit(36);
  }, [query, facultyFilter, deptFilter, rankFilter, activeOnly, sortBy]);

  const deptOptions = useMemo(() => {
    const list = overview?.departments ?? [];
    return facultyFilter ? list.filter((d) => d.facultyAbbr === facultyFilter) : list;
  }, [overview, facultyFilter]);

  const topInterests = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of faculty) {
      for (const ri of f.researchInterests) {
        const clean = ri.trim();
        if (clean.length > 3 && clean.length < 32) {
          counts.set(clean, (counts.get(clean) ?? 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name]) => name);
  }, [faculty]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faculty
      .filter((f) => {
        if (facultyFilter && f.facultyAbbr !== facultyFilter) return false;
        if (deptFilter && f.deptSlug !== deptFilter) return false;
        if (rankFilter && normalizeDesignation(f.designation) !== rankFilter) return false;
        if (activeOnly && f.studyLeave) return false;
        if (q) {
          const blob = `${f.name} ${f.designation} ${f.deptName} ${f.deptAbbr} ${f.researchInterests.join(" ")} ${f.qualification} ${f.bio}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "citations") return (b.citations ?? -1) - (a.citations ?? -1) || totalOutputs(b) - totalOutputs(a);
        if (sortBy === "hindex") return (b.hIndex ?? -1) - (a.hIndex ?? -1) || (b.citations ?? -1) - (a.citations ?? -1);
        if (sortBy === "outputs") return totalOutputs(b) - totalOutputs(a) || a.name.localeCompare(b.name);
        if (sortBy === "journals") return b.journalCount - a.journalCount || a.name.localeCompare(b.name);
        if (sortBy === "projects") return b.projectCount - a.projectCount || totalOutputs(b) - totalOutputs(a);
        if (sortBy === "rank") return rankScore(b.designation) - rankScore(a.designation) || (b.citations ?? -1) - (a.citations ?? -1);
        return a.name.localeCompare(b.name);
      });
  }, [faculty, query, facultyFilter, deptFilter, rankFilter, activeOnly, sortBy]);

  const handleToggleCompare = (username: string) => {
    const res = toggleCompare(username);
    if (res.limitReached) {
      setCompareToast("You can compare up to 4 supervisors at once. Remove one from the Compare bar below.");
      setTimeout(() => setCompareToast(""), 3200);
    }
  };

  const resetFilters = () => {
    setQuery("");
    setFacultyFilter("");
    setDeptFilter("");
    setRankFilter("");
    setActiveOnly(false);
    setSearchParams({});
  };

  if (error) return <ErrorState message={error} />;
  if (!overview) return <LoadingState label="Loading all 378 JUST faculty profiles & citations…" />;

  const visible = filtered.slice(0, limit);
  const hasFilters = Boolean(query || facultyFilter || deptFilter || rankFilter || activeOnly);
  const matchedCitationCount = faculty.filter((f) => f.citations != null).length;

  return (
    <div className="pb-20">
      <PageHeader
        eyebrow="Supervisor & Faculty Directory"
        title="JUST Faculty Researchers"
        subtitle={`Explore ${faculty.length} faculty profiles across ${overview.liveCounts.faculties} faculties and ${overview.liveCounts.departments} departments. Individual citations & h-index verified via OpenAlex (${matchedCitationCount} matched).`}
        actions={
          compareUsernames.length > 0 ? (
            <Link
              to="/planner?tab=compare"
              className="inline-flex items-center gap-2 rounded-xl bg-[#06468F] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#053875]"
            >
              <GitCompareArrows className="h-4 w-4" />
              Compare {compareUsernames.length} Selected
            </Link>
          ) : undefined
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {compareToast && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
            {compareToast}
          </div>
        )}

        {/* Filter bar */}
        <div className="card-surface rounded-2xl p-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, topic, keyword, degree…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#06468F] focus:bg-white"
              />
            </div>

            <select
              value={facultyFilter}
              onChange={(e) => {
                setFacultyFilter(e.target.value);
                setDeptFilter("");
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-3"
              aria-label="Filter by faculty"
            >
              <option value="">All Faculties (8)</option>
              {overview.faculties.map((fac) => (
                <option key={fac.id} value={fac.abbr}>
                  {fac.name.replace("Faculty of ", "")}
                </option>
              ))}
            </select>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-3"
              aria-label="Filter by department"
            >
              <option value="">All Departments ({deptOptions.length})</option>
              {deptOptions.map((d) => (
                <option key={d.id} value={d.slug}>
                  {d.abbr} — {d.name}
                </option>
              ))}
            </select>

            <select
              value={rankFilter}
              onChange={(e) => setRankFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-2"
              aria-label="Filter by designation"
            >
              <option value="">All Ranks</option>
              <option value="Professor">Professor</option>
              <option value="Associate Professor">Associate Prof.</option>
              <option value="Assistant Professor">Assistant Prof.</option>
              <option value="Lecturer">Lecturer</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={activeOnly}
                  onChange={(e) => setActiveOnly(e.target.checked)}
                  className="rounded border-slate-300 text-[#06468F] focus:ring-[#06468F]"
                />
                Exclude faculty on study leave
              </label>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-3 w-3" /> Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-[#06468F]"
                aria-label="Sort faculty"
              >
                <option value="citations">Sort: Total Citations</option>
                <option value="hindex">Sort: h-index</option>
                <option value="outputs">Sort: Total Outputs</option>
                <option value="journals">Sort: Journal Articles</option>
                <option value="projects">Sort: Funded Projects</option>
                <option value="rank">Sort: Seniority Rank</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>

              <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md p-1.5 ${viewMode === "grid" ? "bg-white text-[#06468F] shadow-sm" : "text-slate-500"}`}
                  aria-label="Grid view"
                >
                  <Grid2x2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`rounded-md p-1.5 ${viewMode === "table" ? "bg-white text-[#06468F] shadow-sm" : "text-slate-500"}`}
                  aria-label="Table view"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {topInterests.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400">Topics:</span>
              {topInterests.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setQuery(topic)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-[#06468F]/40 hover:bg-[#EDF5FD] hover:text-[#06468F]"
                >
                  {topic}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing <strong className="text-[#0B1A2E]">{visible.length}</strong> of{" "}
            <strong className="text-[#0B1A2E]">{filtered.length}</strong> faculty researchers
          </span>
          <span className="text-[11px] text-slate-400">
            Citations &amp; h-index from OpenAlex author records; &ldquo;—&rdquo; means no verified OpenAlex profile match yet.
          </span>
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No matching faculty found"
              subtitle="Try broadening your search keyword or clearing a department/rank filter."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg bg-[#06468F] px-4 py-2 text-xs font-semibold text-white"
                >
                  Clear All Filters
                </button>
              }
            />
          </div>
        ) : viewMode === "grid" ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((f) => {
              const saved = isShortlisted(f.username);
              const cmp = isCompared(f.username);
              return (
                <article
                  key={f.id}
                  className={`card-surface card-surface-hover flex flex-col justify-between rounded-2xl p-5 ${
                    cmp ? "ring-2 ring-[#06468F]/45" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <Link to={`/faculty/${f.username}`}>
                        <FacultyAvatar name={f.name} src={f.image} size="lg" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            to={`/departments/${f.deptSlug}`}
                            className="rounded bg-[#06468F]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#06468F] hover:underline"
                          >
                            {f.deptAbbr}
                          </Link>
                          {f.studyLeave && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                              Study Leave
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/faculty/${f.username}`}
                          className="mt-1 block font-display text-base font-bold leading-snug text-[#0B1A2E] hover:text-[#06468F]"
                        >
                          {f.name}
                        </Link>
                        <p className="text-xs font-medium text-slate-500">{f.designation}</p>
                      </div>
                    </div>

                    {f.researchInterests.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {f.researchInterests.slice(0, 3).map((ri) => (
                          <span
                            key={ri}
                            className="max-w-[200px] truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600"
                            title={ri}
                          >
                            {ri}
                          </span>
                        ))}
                        {f.researchInterests.length > 3 && (
                          <span className="rounded-md px-1.5 py-0.5 text-[11px] text-slate-400">
                            +{f.researchInterests.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3.5">
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[10.5px]">
                      <div className="rounded-lg bg-[#EDF5FD] py-1.5" title="OpenAlex Total Citations">
                        <div className="font-display text-sm font-extrabold text-[#06468F]">
                          {formatCitations(f.citations)}
                        </div>
                        <div className="text-[#045CA6] font-medium">Citations</div>
                      </div>
                      <div className="rounded-lg bg-slate-50 py-1.5" title="OpenAlex h-index">
                        <div className="font-display text-sm font-extrabold text-[#0B1A2E]">
                          {f.hIndex != null ? f.hIndex : "—"}
                        </div>
                        <div className="text-slate-500">h-index</div>
                      </div>
                      <div className="rounded-lg bg-slate-50 py-1.5">
                        <div className="font-display text-sm font-extrabold text-[#045CA6]">
                          {f.journalCount}
                        </div>
                        <div className="text-slate-500">Journals</div>
                      </div>
                      <div className="rounded-lg bg-slate-50 py-1.5">
                        <div className="font-display text-sm font-extrabold text-[#0B1A2E]">
                          {f.projectCount}
                        </div>
                        <div className="text-slate-500">Projects</div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleShortlist(f.username)}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          saved
                            ? "border-[#06468F] bg-[#06468F] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]"
                        }`}
                      >
                        {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                        {saved ? "Shortlisted" : "Shortlist"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCompare(f.username)}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          cmp
                            ? "border-[#045CA6] bg-[#EDF5FD] text-[#06468F]"
                            : "border-slate-200 bg-white text-slate-600 hover:border-[#06468F]/40"
                        }`}
                        title="Add to side-by-side comparison"
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                        {cmp ? "Added" : "Compare"}
                      </button>
                      <Link
                        to={`/faculty/${f.username}`}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        title="View full profile"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Faculty Member</th>
                  <th className="px-4 py-3">Dept</th>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3 text-right">Citations</th>
                  <th className="px-4 py-3 text-right">h-index</th>
                  <th className="px-4 py-3 text-right">Journals</th>
                  <th className="px-4 py-3 text-right">Confs</th>
                  <th className="px-4 py-3 text-right">Projects</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link to={`/faculty/${f.username}`} className="flex items-center gap-2.5 font-semibold text-[#0B1A2E] hover:text-[#06468F]">
                        <FacultyAvatar name={f.name} src={f.image} size="sm" />
                        <span>{f.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-[#06468F]/10 px-1.5 py-0.5 text-xs font-bold text-[#06468F]">
                        {f.deptAbbr}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{f.designation}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#06468F]">
                      {formatCitations(f.citations)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      {f.hIndex != null ? f.hIndex : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">{f.journalCount}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600">{f.conferenceCount}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600">{f.projectCount}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleShortlist(f.username)}
                          className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                            isShortlisted(f.username)
                              ? "border-[#06468F] bg-[#06468F] text-white"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          {isShortlisted(f.username) ? "Saved" : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(f.username)}
                          className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                            isCompared(f.username)
                              ? "border-[#045CA6] bg-[#EDF5FD] text-[#06468F]"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          Cmp
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > visible.length && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setLimit((l) => l + 36)}
              className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-[#06468F] shadow-sm transition hover:border-[#06468F]/40 hover:bg-[#EDF5FD]"
            >
              Load more faculty ({filtered.length - visible.length} remaining)
            </button>
          </div>
        )}
      </div>

      <FloatingCompareBar faculty={faculty} />
    </div>
  );
};
