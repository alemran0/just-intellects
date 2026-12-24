import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Building2, ExternalLink, FlaskConical, Handshake, Search, Users } from "lucide-react";
import { ErrorState, FacultyAvatar, LoadingState, PageHeader } from "../components/SharedUI";
import { getCampus, getOverview, getProjects } from "../lib/data";
import { formatNumber, safeImageUrl } from "../lib/utils";
import type { CampusBundle, OverviewData, ProjectsBundle } from "../types";

export const DepartmentsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "labs"
      ? "labs"
      : searchParams.get("tab") === "clubs"
      ? "clubs"
      : searchParams.get("tab") === "institutes"
      ? "institutes"
      : "departments";

  const [tab, setTab] = useState<"departments" | "faculties" | "labs" | "clubs" | "institutes">(initialTab);
  const [facultyFilter, setFacultyFilter] = useState(searchParams.get("faculty") || "");
  const [query, setQuery] = useState("");

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [projects, setProjects] = useState<ProjectsBundle | null>(null);
  const [campus, setCampus] = useState<CampusBundle | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getOverview(), getProjects(), getCampus()])
      .then(([o, p, c]) => {
        setOverview(o);
        setProjects(p);
        setCampus(c);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load directory"));
  }, []);

  const filteredDepts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (overview?.departments ?? []).filter((d) => {
      if (facultyFilter && d.facultyAbbr !== facultyFilter) return false;
      if (q && !`${d.name} ${d.abbr} ${d.facultyName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [overview, facultyFilter, query]);

  const filteredLabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (projects?.labs ?? []).filter(
      (l) => !q || `${l.name} ${l.deptName} ${l.deptAbbr} ${l.location} ${l.description}`.toLowerCase().includes(q)
    );
  }, [projects, query]);

  if (error) return <ErrorState message={error} />;
  if (!overview || !projects || !campus) return <LoadingState label="Loading JUST academic units & laboratories…" />;

  return (
    <div>
      <PageHeader
        eyebrow="Academic Architecture"
        title="Faculties, Departments & Labs"
        subtitle={`Complete directory of ${overview.liveCounts.faculties} faculties, ${overview.liveCounts.departments} departments, ${overview.liveCounts.labs} research laboratories, ${overview.liveCounts.clubs} academic clubs, institutes, and industry collaborations.`}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { k: "departments", label: `Departments (${overview.departments.length})` },
            { k: "faculties", label: `Faculties & Deans (${overview.faculties.length})` },
            { k: "labs", label: `Research Labs (${projects.labs.length})` },
            { k: "clubs", label: `Clubs (${projects.clubs.length})` },
            { k: "institutes", label: `Institutes, Centers & Industry` },
          ].map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => setTab(t.k as typeof tab)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.k
                  ? "bg-[#06468F] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-[#06468F]/40"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(tab === "departments" || tab === "labs") && (
          <div className="mt-4 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === "departments" ? "Search department or abbreviation…" : "Search lab name, room, department…"}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#06468F]"
              />
            </div>

            {tab === "departments" && (
              <select
                value={facultyFilter}
                onChange={(e) => setFacultyFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#06468F]"
              >
                <option value="">All 8 Faculties</option>
                {overview.faculties.map((f) => (
                  <option key={f.id} value={f.abbr}>
                    {f.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* DEPARTMENTS */}
        {tab === "departments" && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDepts.map((d) => (
              <Link
                key={d.id}
                to={`/departments/${d.slug}`}
                className="card-surface card-surface-hover group flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#06468F]/10 px-2 py-0.5 text-xs font-extrabold text-[#06468F]">
                      {d.abbr}
                    </span>
                    <span className="truncate text-[10.5px] font-medium text-slate-500">
                      {d.facultyName.replace("Faculty of ", "")}
                    </span>
                  </div>
                  <h2 className="mt-2.5 font-display text-base font-bold leading-snug text-[#0B1A2E] group-hover:text-[#06468F]">
                    {d.name}
                  </h2>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-3 text-center text-[10.5px]">
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <div className="font-display text-sm font-bold text-[#0B1A2E]">{d.facultyCount}</div>
                    <div className="text-slate-500">Faculty</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <div className="font-display text-sm font-bold text-[#06468F]">{formatNumber(d.journalCount)}</div>
                    <div className="text-slate-500">Journ.</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <div className="font-display text-sm font-bold text-[#045CA6]">{d.projectCount}</div>
                    <div className="text-slate-500">Proj.</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <div className="font-display text-sm font-bold text-slate-700">{d.labCount}</div>
                    <div className="text-slate-500">Labs</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* FACULTIES & DEANS */}
        {tab === "faculties" && (
          <div className="mt-6 space-y-5">
            {overview.faculties.map((f) => {
              const depts = overview.departments.filter((d) => d.facultyId === f.id);
              return (
                <article key={f.id} className="card-surface overflow-hidden rounded-2xl">
                  <div className="just-stripe h-1.5 w-full" />
                  <div className="grid gap-6 p-6 md:grid-cols-12">
                    <div className="md:col-span-4 flex flex-col gap-3">
                      <div className="flex items-center gap-3.5">
                        <FacultyAvatar name={f.dean || f.name} src={f.deanImage} size="lg" />
                        <div>
                          <span className="rounded bg-[#06468F]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#06468F]">
                            {f.abbr}
                          </span>
                          <h2 className="mt-1 font-display text-base font-extrabold text-[#0B1A2E]">
                            {f.name}
                          </h2>
                          {f.dean && <p className="text-xs text-slate-500">Dean: {f.dean}</p>}
                        </div>
                      </div>
                      {f.contact && (
                        <p className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed">
                          {f.contact}
                        </p>
                      )}
                    </div>

                    <div className="md:col-span-8 space-y-4">
                      {f.about && (
                        <p className="text-sm leading-relaxed text-slate-700">{f.about}</p>
                      )}
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Departments ({depts.length})
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {depts.map((d) => (
                            <Link
                              key={d.id}
                              to={`/departments/${d.slug}`}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#06468F]/40 hover:bg-[#EDF5FD] hover:text-[#06468F]"
                            >
                              {d.abbr} · {d.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* LABS */}
        {tab === "labs" && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredLabs.map((l) => {
              const img = safeImageUrl(l.coverImage);
              return (
                <article key={l.id} className="card-surface overflow-hidden rounded-2xl flex flex-col">
                  {img ? (
                    <div className="h-40 w-full overflow-hidden bg-slate-100">
                      <img src={img} alt={l.name} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-20 items-center gap-2 bg-gradient-to-r from-[#06468F]/8 to-[#4CA9F0]/12 px-5 text-[#06468F]">
                      <FlaskConical className="h-5 w-5" />
                      <span className="text-xs font-bold uppercase tracking-wider">JUST Research Lab</span>
                    </div>
                  )}
                  <div className="flex-1 p-5">
                    {l.deptAbbr && (
                      <Link
                        to={`/departments/${l.deptAbbr.toLowerCase()}`}
                        className="inline-block rounded bg-[#06468F]/10 px-2 py-0.5 text-[10px] font-bold text-[#06468F]"
                      >
                        {l.deptAbbr}
                      </Link>
                    )}
                    <h3 className="mt-2 font-display text-sm font-bold text-[#0B1A2E]">{l.name}</h3>
                    {l.location && <p className="mt-1 text-xs font-medium text-slate-500">{l.location}</p>}
                    {l.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-4">{l.description}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* CLUBS */}
        {tab === "clubs" && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.clubs.map((c) => (
              <article key={c.id} className="card-surface rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#4CA9F0]/15 text-[#06468F]">
                    <Users className="h-4.5 w-4.5" />
                  </span>
                  {c.deptAbbr && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-600">
                      {c.deptAbbr}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#0B1A2E]">{c.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {c.description || "Student academic and extracurricular club at JUST."}
                </p>
              </article>
            ))}
          </div>
        )}

        {/* INSTITUTES, RESEARCH CENTERS & INDUSTRY */}
        {tab === "institutes" && (
          <div className="mt-6 space-y-8">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1A2E]">
                <Building2 className="h-5 w-5 text-[#06468F]" /> Institutes ({campus.institutes.length})
              </h2>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {campus.institutes.map((ins) => (
                  <article key={ins.id} className="card-surface rounded-2xl p-5">
                    <h3 className="font-display text-base font-bold text-[#0B1A2E]">{ins.name}</h3>
                    {ins.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-5">{ins.description}</p>
                    )}
                    {ins.url && (
                      <a href={ins.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F] hover:underline">
                        Visit page <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </div>

            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1A2E]">
                <FlaskConical className="h-5 w-5 text-[#045CA6]" /> Research Centers &amp; Labs ({campus.researchCenters.length})
              </h2>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                {campus.researchCenters.map((rc) => (
                  <article key={rc.id} className="card-surface rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B1A2E]">{rc.name}</h3>
                    {rc.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-5">{rc.description}</p>
                    )}
                    {rc.url && (
                      <a href={rc.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F] hover:underline">
                        Official page <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </div>

            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1A2E]">
                <Handshake className="h-5 w-5 text-emerald-700" /> Industrial Collaborations ({projects.industry.length})
              </h2>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {projects.industry.map((ind) => (
                  <article key={ind.id} className="card-surface rounded-2xl p-5">
                    <h3 className="font-display text-sm font-bold text-[#0B1A2E]">{ind.title || "Industry Partner"}</h3>
                    {ind.description && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{ind.description}</p>
                    )}
                    {ind.link && (
                      <a href={ind.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F] hover:underline">
                        Learn more <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
