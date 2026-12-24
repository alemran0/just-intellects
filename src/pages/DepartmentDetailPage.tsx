import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, FlaskConical } from "lucide-react";
import { ErrorState, FacultyAvatar, LoadingState } from "../components/SharedUI";
import { getFaculty, getOverview, getProjects, getPublications } from "../lib/data";
import { formatNumber, totalOutputs } from "../lib/utils";
import type { Department, FacultyMember, ProjectsBundle, Publication } from "../types";

export const DepartmentDetailPage: React.FC = () => {
  const { slug = "" } = useParams();
  const [dept, setDept] = useState<Department | null>(null);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [projects, setProjects] = useState<ProjectsBundle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([getOverview(), getFaculty(), getPublications(), getProjects()])
      .then(([o, f, p, pr]) => {
        const d = o.departments.find((x) => x.slug === slug.toLowerCase() || x.abbr.toLowerCase() === slug.toLowerCase()) || null;
        setDept(d);
        setFaculty(f);
        setPubs(p);
        setProjects(pr);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  const deptFaculty = useMemo(
    () =>
      dept
        ? faculty.filter((f) => f.departmentId === dept.id).sort((a, b) => totalOutputs(b) - totalOutputs(a))
        : [],
    [dept, faculty]
  );

  const deptPubs = useMemo(
    () => (dept ? pubs.filter((p) => p.deptId === dept.id).slice(0, 15) : []),
    [dept, pubs]
  );

  const deptLabs = useMemo(
    () => (dept && projects ? projects.labs.filter((l) => l.deptId === dept.id || l.deptAbbr.toLowerCase() === dept.slug) : []),
    [dept, projects]
  );

  const deptClubs = useMemo(
    () => (dept && projects ? projects.clubs.filter((c) => c.deptAbbr.toLowerCase() === dept.slug) : []),
    [dept, projects]
  );

  if (loading) return <LoadingState label="Loading department profile…" />;
  if (!dept) return <ErrorState message={`Department "${slug}" was not found.`} />;

  return (
    <div>
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Link to="/departments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#06468F]">
            <ArrowLeft className="h-3.5 w-3.5" /> All Departments
          </Link>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#06468F] px-2.5 py-0.5 text-xs font-extrabold text-white">
                  {dept.abbr}
                </span>
                <span className="text-xs font-semibold text-slate-500">{dept.facultyName}</span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0B1A2E]">
                Department of {dept.name}
              </h1>
            </div>

            <a
              href={dept.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#06468F] hover:border-[#06468F]/40 hover:bg-[#EDF5FD]"
            >
              Official Dept Site <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: "Faculty", val: deptFaculty.length },
              { label: "Journals", val: formatNumber(dept.journalCount) },
              { label: "Conferences", val: formatNumber(dept.conferenceCount) },
              { label: "Funded Projects", val: dept.projectCount },
              { label: "Labs", val: deptLabs.length },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <div className="font-display text-2xl font-extrabold text-[#06468F]">{k.val}</div>
                <div className="text-[11px] font-semibold text-slate-600">{k.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* Faculty Grid */}
        <section>
          <h2 className="font-display text-xl font-extrabold text-[#0B1A2E]">
            Faculty Members ({deptFaculty.length})
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {deptFaculty.map((f) => (
              <Link
                key={f.id}
                to={`/faculty/${f.username}`}
                className="card-surface card-surface-hover flex items-start gap-3.5 rounded-2xl p-4"
              >
                <FacultyAvatar name={f.name} src={f.image} size="md" />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#0B1A2E]">{f.name}</div>
                  <div className="text-xs text-slate-500">{f.designation}</div>
                  <div className="mt-1.5 text-[11px] font-semibold text-[#06468F]">
                    {f.citations != null ? `${f.citations.toLocaleString("en-US")} Cit. · ` : ""}
                    {f.journalCount} J · {f.conferenceCount} C · {f.projectCount} Proj
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Labs & Clubs */}
        {(deptLabs.length > 0 || deptClubs.length > 0) && (
          <section className="grid gap-6 lg:grid-cols-2">
            {deptLabs.length > 0 && (
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1A2E]">
                  <FlaskConical className="h-4.5 w-4.5 text-[#06468F]" /> Research Laboratories ({deptLabs.length})
                </h2>
                <div className="mt-3 space-y-3">
                  {deptLabs.map((l) => (
                    <div key={l.id} className="card-surface rounded-2xl p-4">
                      <h3 className="font-display text-sm font-bold text-[#0B1A2E]">{l.name}</h3>
                      {l.location && <p className="text-xs text-slate-500">{l.location}</p>}
                      {l.description && <p className="mt-1.5 text-xs text-slate-600 line-clamp-3">{l.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {deptClubs.length > 0 && (
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#0B1A2E]">
                  Student Clubs ({deptClubs.length})
                </h2>
                <div className="mt-3 space-y-3">
                  {deptClubs.map((c) => (
                    <div key={c.id} className="card-surface rounded-2xl p-4">
                      <h3 className="font-display text-sm font-bold text-[#0B1A2E]">{c.name}</h3>
                      <p className="mt-1 text-xs text-slate-600">{c.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Recent Publications */}
        {deptPubs.length > 0 && (
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold text-[#0B1A2E]">
                Recent Department Publications
              </h2>
              <Link to={`/papers?q=${dept.abbr}`} className="text-xs font-semibold text-[#06468F] hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {deptPubs.map((p) => (
                <div key={p.id} className="card-surface rounded-xl p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded bg-[#06468F]/10 px-2 py-0.5 font-bold uppercase text-[#06468F]">
                      {p.type}
                    </span>
                    {p.year && <span className="font-mono text-slate-600">{p.year}</span>}
                    {p.venue && <span className="text-slate-500">{p.venue}</span>}
                  </div>
                  <div className="mt-1 font-semibold text-[#0B1A2E]">
                    {p.link ? (
                      <a href={p.link} target="_blank" rel="noreferrer" className="hover:text-[#06468F] hover:underline">
                        {p.title}
                      </a>
                    ) : (
                      p.title
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
