import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bookmark, BookmarkCheck, ExternalLink, Quote, Search } from "lucide-react";
import { CitationModal, EmptyState, ErrorState, LoadingState, PageHeader } from "../components/SharedUI";
import { usePlanner } from "../context/PlannerContext";
import { getOpenAlexWorks, getOverview, getProjects, getPublications } from "../lib/data";
import { formatNumber } from "../lib/utils";
import type { OpenAlexWork, OverviewData, ProjectsBundle, Publication } from "../types";

export const PapersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { isPaperSaved, togglePaper } = usePlanner();

  const initialSource =
    searchParams.get("source") === "openalex"
      ? "openalex"
      : searchParams.get("source") === "projects"
      ? "projects"
      : "just";

  const [source, setSource] = useState<"just" | "openalex" | "projects">(initialSource);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [oaWorks, setOaWorks] = useState<OpenAlexWork[]>([]);
  const [projects, setProjects] = useState<ProjectsBundle | null>(null);
  const [error, setError] = useState("");

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [oaOnly, setOaOnly] = useState(false);
  const [oaSort, setOaSort] = useState<"cited" | "newest">("cited");
  const [projSubTab, setProjSubTab] = useState<"funded" | "theses" | "academic">("funded");
  const [limit, setLimit] = useState(30);
  const [citeItem, setCiteItem] = useState<Publication | OpenAlexWork | null>(null);
  const [expandedAbstract, setExpandedAbstract] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getOverview(), getPublications(), getOpenAlexWorks(), getProjects()])
      .then(([o, p, w, pr]) => {
        setOverview(o);
        setPubs(p);
        setOaWorks(w);
        setProjects(pr);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load publications"));
  }, []);

  useEffect(() => {
    setLimit(30);
  }, [source, query, typeFilter, deptFilter, yearFilter, oaOnly, oaSort, projSubTab]);

  const filteredJust = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pubs.filter((p) => {
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (deptFilter && p.deptAbbr.toLowerCase() !== deptFilter) return false;
      if (yearFilter && String(p.year || "") !== yearFilter) return false;
      if (q) {
        const blob = `${p.title} ${p.authors} ${p.venue} ${p.teacherName} ${p.deptName} ${p.deptAbbr}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [pubs, query, typeFilter, deptFilter, yearFilter]);

  const filteredOA = useMemo(() => {
    const q = query.trim().toLowerCase();
    return oaWorks
      .filter((w) => {
        if (oaOnly && !w.isOA) return false;
        if (yearFilter && String(w.year || "") !== yearFilter) return false;
        if (q) {
          const blob = `${w.title} ${w.venue} ${w.topics.join(" ")} ${w.justAuthors.join(" ")} ${w.authors.join(" ")}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        oaSort === "cited" ? b.citedBy - a.citedBy : (b.year || 0) - (a.year || 0)
      );
  }, [oaWorks, query, oaOnly, yearFilter, oaSort]);

  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    const q = query.trim().toLowerCase();
    if (projSubTab === "funded") {
      return projects.officialProjects.filter((p) =>
        !q || `${p.title} ${p.teacherName} ${p.deptAbbr} ${p.deptName}`.toLowerCase().includes(q)
      );
    }
    if (projSubTab === "theses") {
      return projects.theses.filter((t) =>
        !q || `${t.title} ${t.supervisorName} ${t.deptAbbr} ${t.members.join(" ")} ${t.program}`.toLowerCase().includes(q)
      );
    }
    return projects.academicProjects.filter((a) =>
      !q || `${a.title} ${a.members.join(" ")} ${a.program}`.toLowerCase().includes(q)
    );
  }, [projects, projSubTab, query]);

  if (error) return <ErrorState message={error} />;
  if (!overview || !projects) return <LoadingState label="Loading indexed papers, books & projects…" />;

  const lc = overview.liveCounts;
  const years = Array.from({ length: 12 }, (_, i) => 2027 - i);

  return (
    <div>
      <PageHeader
        eyebrow="Indexed Research Repository"
        title="Publications, Projects & Theses"
        subtitle={`Search ${formatNumber(lc.journals)} journal articles, ${formatNumber(lc.conferences)} conference papers, ${lc.books} books/chapters, ${lc.patents} patents, OpenAlex high-impact records, ${lc.fundedProjects} funded projects, and ${lc.theses} student theses.`}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Source Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: "just", label: `JUST Faculty Records (${formatNumber(pubs.length)})` },
            { key: "openalex", label: `OpenAlex High-Impact & OA (${oaWorks.length})` },
            { key: "projects", label: `Projects & Theses (${lc.fundedProjects + lc.theses + lc.academicProjects})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSource(t.key as typeof source)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                source === t.key
                  ? "bg-[#06468F] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search & Filter Controls */}
        <div className="card-surface mt-4 rounded-2xl p-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, author, venue, topic, keyword…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#06468F] focus:bg-white"
              />
            </div>

            {source === "just" && (
              <>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-2"
                >
                  <option value="all">All Types</option>
                  <option value="journal">Journals</option>
                  <option value="conference">Conferences</option>
                  <option value="book">Books / Chapters</option>
                  <option value="patent">Patents</option>
                </select>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-3"
                >
                  <option value="">All Departments</option>
                  {overview.departments.map((d) => (
                    <option key={d.id} value={d.abbr.toLowerCase()}>
                      {d.abbr} — {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-2"
                >
                  <option value="">Any Year</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </>
            )}

            {source === "openalex" && (
              <>
                <select
                  value={oaSort}
                  onChange={(e) => setOaSort(e.target.value as typeof oaSort)}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-3"
                >
                  <option value="cited">Sort: Most Cited</option>
                  <option value="newest">Sort: Newest First</option>
                </select>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#06468F] md:col-span-2"
                >
                  <option value="">Any Year</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 md:col-span-2">
                  <input
                    type="checkbox"
                    checked={oaOnly}
                    onChange={(e) => setOaOnly(e.target.checked)}
                    className="rounded border-slate-300 text-[#06468F]"
                  />
                  Open Access
                </label>
              </>
            )}

            {source === "projects" && (
              <div className="flex flex-wrap gap-1.5 md:col-span-7">
                {[
                  { k: "funded", label: `Funded Projects (${projects.officialProjects.length})` },
                  { k: "theses", label: `Student Theses (${projects.theses.length})` },
                  { k: "academic", label: `Academic Projects (${projects.academicProjects.length})` },
                ].map((st) => (
                  <button
                    key={st.k}
                    type="button"
                    onClick={() => setProjSubTab(st.k as typeof projSubTab)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                      projSubTab === st.k
                        ? "bg-[#EDF5FD] text-[#06468F] ring-1 ring-[#06468F]/25"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Listings */}
        <div className="mt-5 space-y-3">
          {source === "just" && (
            <>
              <div className="text-xs text-slate-500">
                Showing <strong className="text-[#0B1A2E]">{Math.min(limit, filteredJust.length)}</strong> of{" "}
                <strong className="text-[#0B1A2E]">{formatNumber(filteredJust.length)}</strong> records
              </div>
              {filteredJust.length === 0 ? (
                <EmptyState title="No publications match" subtitle="Try removing a filter or using a shorter keyword." />
              ) : (
                filteredJust.slice(0, limit).map((p) => {
                  const saved = isPaperSaved(p.id);
                  return (
                    <article key={p.id} className="card-surface card-surface-hover rounded-2xl p-4 sm:p-5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-[#06468F]/10 px-2 py-0.5 font-bold uppercase text-[#06468F]">
                          {p.type}
                        </span>
                        {p.year && <span className="font-mono font-semibold text-slate-700">{p.year}</span>}
                        {p.deptAbbr && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                            {p.deptAbbr}
                          </span>
                        )}
                        {p.venue && <span className="truncate font-medium text-slate-500">{p.venue}</span>}
                      </div>

                      <h3 className="mt-2 font-display text-[15px] font-bold leading-snug text-[#0B1A2E]">
                        {p.link ? (
                          <a href={p.link} target="_blank" rel="noreferrer" className="hover:text-[#06468F] hover:underline">
                            {p.title}
                          </a>
                        ) : (
                          p.title
                        )}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {p.authors && <span className="line-clamp-1">{p.authors}</span>}
                        {p.teacherUsername && (
                          <Link
                            to={`/faculty/${p.teacherUsername}`}
                            className="font-semibold text-[#045CA6] hover:underline"
                          >
                            JUST Profile: {p.teacherName}
                          </Link>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setCiteItem(p)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#06468F]/40 hover:text-[#06468F]"
                        >
                          <Quote className="h-3 w-3" /> Cite
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            togglePaper({
                              id: p.id,
                              title: p.title,
                              venue: p.venue,
                              year: p.year,
                              doi: p.doi,
                              link: p.link,
                              authors: p.authors,
                              source: "just",
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                            saved
                              ? "border-[#06468F] bg-[#06468F] text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:border-[#06468F]/40"
                          }`}
                        >
                          {saved ? <BookmarkCheck className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                          {saved ? "Saved" : "Save"}
                        </button>
                        {p.link && (
                          <a
                            href={p.link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
                          >
                            Source <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
              {filteredJust.length > limit && (
                <div className="pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + 40)}
                    className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
                  >
                    Load more ({formatNumber(filteredJust.length - limit)} remaining)
                  </button>
                </div>
              )}
            </>
          )}

          {source === "openalex" && (
            <>
              <div className="text-xs text-slate-500">
                Showing <strong className="text-[#0B1A2E]">{Math.min(limit, filteredOA.length)}</strong> of{" "}
                <strong className="text-[#0B1A2E]">{filteredOA.length}</strong> curated top-cited &amp; recent OpenAlex works
              </div>
              {filteredOA.slice(0, limit).map((w) => {
                const saved = isPaperSaved(w.id);
                const open = expandedAbstract === w.id;
                return (
                  <article key={w.id} className="card-surface card-surface-hover rounded-2xl p-5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="rounded bg-[#06468F]/10 px-2 py-0.5 font-bold text-[#06468F]">
                        {w.year}
                      </span>
                      {w.isOA && (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          Open Access ({w.oaStatus})
                        </span>
                      )}
                      {w.venue && <span className="font-medium text-slate-600">{w.venue}</span>}
                      <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 font-mono font-bold text-[#0B1A2E]">
                        {formatNumber(w.citedBy)} citations
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-[15px] font-bold leading-snug text-[#0B1A2E]">
                      {w.doi ? (
                        <a href={`https://doi.org/${w.doi}`} target="_blank" rel="noreferrer" className="hover:text-[#06468F] hover:underline">
                          {w.title}
                        </a>
                      ) : (
                        w.title
                      )}
                    </h3>

                    <p className="mt-1.5 text-xs text-slate-500">
                      {w.justAuthors.length > 0 ? (
                        <>
                          <strong className="text-slate-700">JUST:</strong> {w.justAuthors.join(", ")}
                        </>
                      ) : (
                        w.authors.slice(0, 5).join(", ")
                      )}
                    </p>

                    {w.topics.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {w.topics.map((tp) => (
                          <span key={tp} className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200">
                            {tp}
                          </span>
                        ))}
                      </div>
                    )}

                    {open && w.abstract && (
                      <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                        {w.abstract}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {w.abstract && (
                        <button
                          type="button"
                          onClick={() => setExpandedAbstract(open ? null : w.id)}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {open ? "Hide Abstract" : "Read Abstract"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCiteItem(w)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#06468F]/40 hover:text-[#06468F]"
                      >
                        <Quote className="h-3 w-3" /> Cite
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          togglePaper({
                            id: w.id,
                            title: w.title,
                            venue: w.venue,
                            year: w.year,
                            doi: w.doi,
                            link: w.doi ? `https://doi.org/${w.doi}` : w.oaUrl,
                            authors: w.authors.join(", "),
                            source: "openalex",
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                          saved ? "border-[#06468F] bg-[#06468F] text-white" : "border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        {saved ? <BookmarkCheck className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                        {saved ? "Saved" : "Save"}
                      </button>
                      {(w.doi || w.oaUrl) && (
                        <a
                          href={w.doi ? `https://doi.org/${w.doi}` : w.oaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
                        >
                          DOI / PDF <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
              {filteredOA.length > limit && (
                <div className="pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + 40)}
                    className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-[#06468F]"
                  >
                    Load more ({filteredOA.length - limit} remaining)
                  </button>
                </div>
              )}
            </>
          )}

          {source === "projects" && (
            <>
              <div className="text-xs text-slate-500">
                Showing <strong className="text-[#0B1A2E]">{Math.min(limit, filteredProjects.length)}</strong> of{" "}
                <strong className="text-[#0B1A2E]">{filteredProjects.length}</strong> records
              </div>
              {filteredProjects.slice(0, limit).map((item) => {
                if (projSubTab === "funded" && "kind" in item && item.kind === "funded") {
                  return (
                    <article key={item.id} className="card-surface rounded-2xl p-4">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-[#06468F]/10 px-2 py-0.5 font-bold uppercase text-[#06468F]">
                          Funded Research Project
                        </span>
                        {item.deptAbbr && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                            {item.deptAbbr}
                          </span>
                        )}
                        {(item.startedOn || item.endingOn) && (
                          <span className="text-slate-500">
                            {item.startedOn} {item.endingOn ? `→ ${item.endingOn}` : ""}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-sm font-bold text-[#0B1A2E]">{item.title}</h3>
                      {item.teacherUsername && (
                        <Link
                          to={`/faculty/${item.teacherUsername}`}
                          className="mt-1.5 inline-block text-xs font-semibold text-[#045CA6] hover:underline"
                        >
                          PI: {item.teacherName}
                        </Link>
                      )}
                    </article>
                  );
                }
                if (projSubTab === "theses" && "supervisorName" in item) {
                  return (
                    <article key={item.id} className="card-surface rounded-2xl p-4">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-emerald-50 px-2 py-0.5 font-bold uppercase text-emerald-700">
                          {item.program || "Thesis"}
                        </span>
                        {item.session && <span className="text-slate-500">Session {item.session}</span>}
                        {item.deptAbbr && <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold">{item.deptAbbr}</span>}
                      </div>
                      <h3 className="mt-2 font-display text-sm font-bold text-[#0B1A2E]">{item.title}</h3>
                      <div className="mt-1.5 text-xs text-slate-500">
                        {item.members.length > 0 && <span>Students: {item.members.join(", ")} · </span>}
                        {item.supervisorUsername && (
                          <Link to={`/faculty/${item.supervisorUsername}`} className="font-semibold text-[#045CA6] hover:underline">
                            Supervisor: {item.supervisorName}
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                }
                if ("members" in item) {
                  return (
                    <article key={item.id} className="card-surface rounded-2xl p-4">
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold uppercase text-amber-800">
                        Academic Project {"program" in item && item.program ? `· ${item.program}` : ""}
                      </span>
                      <h3 className="mt-2 font-display text-sm font-bold text-[#0B1A2E]">{item.title}</h3>
                      {item.members.length > 0 && (
                        <p className="mt-1 text-xs text-slate-500">Team: {item.members.join(", ")}</p>
                      )}
                    </article>
                  );
                }
                return null;
              })}
              {filteredProjects.length > limit && (
                <div className="pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + 40)}
                    className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-[#06468F]"
                  >
                    Load more ({filteredProjects.length - limit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <CitationModal item={citeItem} onClose={() => setCiteItem(null)} />
    </div>
  );
};
