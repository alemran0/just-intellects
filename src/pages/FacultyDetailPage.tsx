import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  FileEdit,
  GitCompareArrows,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Quote,
} from "lucide-react";
import { FloatingCompareBar } from "../components/FloatingCompareBar";
import { CitationModal, ErrorState, FacultyAvatar, LoadingState } from "../components/SharedUI";
import { usePlanner } from "../context/PlannerContext";
import { getFaculty, getProjects, getPublications } from "../lib/data";
import { copyToClipboard, formatCitations } from "../lib/utils";
import type { FacultyMember, ProjectsBundle, Publication } from "../types";

export const FacultyDetailPage: React.FC = () => {
  const { username = "" } = useParams();
  const {
    isShortlisted,
    toggleShortlist,
    isCompared,
    toggleCompare,
    isPaperSaved,
    togglePaper,
    openCorrectionModal,
  } = usePlanner();

  const [allFaculty, setAllFaculty] = useState<FacultyMember[]>([]);
  const [member, setMember] = useState<FacultyMember | null>(null);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [projects, setProjects] = useState<ProjectsBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"journal" | "conference" | "book" | "patent" | "projects">("journal");
  const [citeItem, setCiteItem] = useState<Publication | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [compareToast, setCompareToast] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([getFaculty(), getPublications(), getProjects()])
      .then(([allFac, allPubs, proj]) => {
        setAllFaculty(allFac);
        const found = allFac.find((f) => f.username === username || f.id === username) || null;
        setMember(found);
        setPubs(allPubs);
        setProjects(proj);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [username]);

  const memberPubs = useMemo(() => {
    if (!member) return { journal: [], conference: [], book: [], patent: [] };
    const mine = pubs.filter((p) => p.teacherId === member.id || p.teacherUsername === member.username);
    return {
      journal: mine.filter((p) => p.type === "journal"),
      conference: mine.filter((p) => p.type === "conference"),
      book: mine.filter((p) => p.type === "book"),
      patent: mine.filter((p) => p.type === "patent"),
    };
  }, [member, pubs]);

  const memberProjects = useMemo(() => {
    if (!member || !projects) return { funded: [], theses: [] };
    return {
      funded: projects.officialProjects.filter((p) => p.teacherId === member.id),
      theses: projects.theses.filter((t) => t.supervisorUsername === member.username),
    };
  }, [member, projects]);

  if (loading) return <LoadingState label="Loading supervisor profile & citations…" />;
  if (!member) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState message={`No faculty profile found for "${username}".`} />
        <div className="text-center">
          <Link to="/faculty" className="text-sm font-semibold text-[#06468F] hover:underline">
            ← Back to Faculty Directory
          </Link>
        </div>
      </div>
    );
  }

  const saved = isShortlisted(member.username);
  const cmp = isCompared(member.username);

  const handleToggleCompare = () => {
    const res = toggleCompare(member.username);
    if (res.limitReached) {
      setCompareToast("Compare limit reached (4 supervisors). Remove one from the Compare bar below.");
      setTimeout(() => setCompareToast(""), 3200);
    }
  };

  const handleCopyEmailDraft = async () => {
    const sampleInterest = member.researchInterests[0] || memberPubs.journal[0]?.title || member.deptName;
    const draft = `Subject: Prospective Thesis / Research Supervision Inquiry — ${member.deptAbbr}\n\nDear ${member.name},\n\nI am a student at Jashore University of Science and Technology exploring thesis research around ${sampleInterest}. After reviewing your profile and recent work${memberPubs.journal[0] ? ` (including "${memberPubs.journal[0].title}")` : ""}, I would be grateful for the opportunity to discuss potential research directions or upcoming openings in your group.\n\nBest regards,\n[Your Name]\n[Student ID / Session / Department]\nJashore University of Science and Technology`;
    const ok = await copyToClipboard(draft);
    if (ok) {
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2600);
    }
  };

  const activeList =
    tab === "journal"
      ? memberPubs.journal
      : tab === "conference"
      ? memberPubs.conference
      : tab === "book"
      ? memberPubs.book
      : memberPubs.patent;

  return (
    <div className="pb-20">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Link to="/faculty" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#06468F]">
            <ArrowLeft className="h-3.5 w-3.5" /> All Faculty
          </Link>

          {compareToast && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
              {compareToast}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <FacultyAvatar name={member.name} src={member.image} size="xl" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/departments/${member.deptSlug}`}
                    className="rounded-md bg-[#06468F]/10 px-2 py-0.5 text-xs font-bold text-[#06468F] hover:underline"
                  >
                    {member.deptAbbr} · {member.deptName}
                  </Link>
                  {member.studyLeave && (
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                      Currently on Study Leave
                    </span>
                  )}
                </div>
                <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0B1A2E] sm:text-3xl">
                  {member.name}
                </h1>
                <p className="text-sm font-semibold text-[#045CA6]">{member.designation}</p>
                <p className="mt-1 text-xs text-slate-500">{member.facultyName}</p>
                {member.qualification && (
                  <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-600">{member.qualification}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {member.openAlexId && (
                    <a
                      href={`https://openalex.org/authors/${member.openAlexId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#06468F]/25 bg-[#EDF5FD] px-2.5 py-1 text-xs font-semibold text-[#06468F] hover:bg-[#DCEBFA]"
                    >
                      OpenAlex Verified <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {member.orcid && (
                    <a
                      href={member.orcid}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      ORCID <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {member.links.scholar && (
                    <a href={member.links.scholar} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]">
                      Google Scholar <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {member.links.researchGate && (
                    <a href={member.links.researchGate} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]">
                      ResearchGate <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {member.links.website && (
                    <a href={member.links.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]">
                      <Globe className="h-3 w-3" /> Website
                    </a>
                  )}
                  {member.links.linkedin && (
                    <a href={member.links.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]">
                      LinkedIn <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 md:min-w-[196px] md:flex-col md:items-stretch">
              <button
                type="button"
                onClick={() => toggleShortlist(member.username)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                  saved ? "border-[#06468F] bg-[#06468F] text-white" : "border-[#06468F]/30 bg-[#EDF5FD] text-[#06468F] hover:bg-[#DCEBFA]"
                }`}
              >
                {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                {saved ? "In Shortlist" : "Shortlist Supervisor"}
              </button>

              <button
                type="button"
                onClick={handleToggleCompare}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                  cmp ? "border-[#045CA6] bg-[#045CA6]/10 text-[#045CA6]" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <GitCompareArrows className="h-4 w-4" />
                {cmp ? "Added to Compare" : "Add to Compare"}
              </button>

              <button
                type="button"
                onClick={handleCopyEmailDraft}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#06468F]/40 hover:text-[#06468F]"
              >
                {emailCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {emailCopied ? "Email Draft Copied!" : "Draft Inquiry Email"}
              </button>

              <button
                type="button"
                onClick={() => openCorrectionModal(member.name)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-1.5 text-[11px] font-medium text-slate-500 hover:text-[#06468F]"
              >
                <FileEdit className="h-3.5 w-3.5" /> Request profile update
              </button>
            </div>
          </div>

          {/* Citation & Research Metrics Strip */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <div className="rounded-xl border border-[#4CA9F0]/45 bg-[#EDF5FD] px-3.5 py-3 col-span-2 sm:col-span-2">
              <div className="font-display text-2xl font-extrabold text-[#06468F]">
                {member.citations != null ? formatCitations(member.citations) : "Not indexed"}
              </div>
              <div className="text-[11px] font-semibold text-[#045CA6]">
                Total Citations {member.openAlexId ? "(OpenAlex)" : ""}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3">
              <div className="font-display text-2xl font-extrabold text-[#0B1A2E]">
                {member.hIndex != null ? member.hIndex : "—"}
              </div>
              <div className="text-[11px] font-semibold text-slate-600">h-index</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3">
              <div className="font-display text-2xl font-extrabold text-[#0B1A2E]">
                {member.i10Index != null ? member.i10Index : "—"}
              </div>
              <div className="text-[11px] font-semibold text-slate-600">i10-index</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
              <div className="font-display text-2xl font-extrabold text-[#06468F]">{memberPubs.journal.length}</div>
              <div className="text-[11px] font-semibold text-slate-600">Journals</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
              <div className="font-display text-2xl font-extrabold text-[#045CA6]">{memberPubs.conference.length}</div>
              <div className="text-[11px] font-semibold text-slate-600">Conferences</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
              <div className="font-display text-2xl font-extrabold text-[#0B1A2E]">{memberPubs.book.length}</div>
              <div className="text-[11px] font-semibold text-slate-600">Books</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
              <div className="font-display text-2xl font-extrabold text-[#0B1A2E]">{memberProjects.funded.length}</div>
              <div className="text-[11px] font-semibold text-slate-600">Projects</div>
            </div>
          </div>
          {member.citations == null && (
            <p className="mt-2 text-[11px] text-slate-500">
              No verified OpenAlex author profile matched automatically for this faculty member.
              {member.links.scholar ? " You can check their live Google Scholar citation count using the button above." : ""}
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="space-y-5 lg:col-span-4">
          <div className="card-surface rounded-2xl p-5">
            <h2 className="font-display text-sm font-bold text-[#0B1A2E]">Office Contact</h2>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-700">
              {member.email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#06468F]" />
                  <a href={`mailto:${member.email}`} className="break-all hover:text-[#06468F] hover:underline">{member.email}</a>
                </li>
              )}
              {member.phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#06468F]" />
                  <span>{member.phone}</span>
                </li>
              )}
              {member.office && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#06468F]" />
                  <span>{member.office}</span>
                </li>
              )}
              {!member.email && !member.phone && !member.office && (
                <li className="text-slate-500">Contact directory info not listed on official profile.</li>
              )}
            </ul>
          </div>

          {member.researchInterests.length > 0 && (
            <div className="card-surface rounded-2xl p-5">
              <h2 className="font-display text-sm font-bold text-[#0B1A2E]">Research Interests</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {member.researchInterests.map((ri) => (
                  <Link
                    key={ri}
                    to={`/planner?tab=matcher&match=${encodeURIComponent(ri)}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#06468F]/40 hover:bg-[#EDF5FD] hover:text-[#06468F]"
                  >
                    {ri}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {member.educations.length > 0 && (
            <div className="card-surface rounded-2xl p-5">
              <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1A2E]">
                <GraduationCap className="h-4 w-4 text-[#06468F]" /> Education
              </h2>
              <ul className="mt-3 space-y-3 text-xs">
                {member.educations.map((e, i) => (
                  <li key={i} className="border-l-2 border-[#4CA9F0] pl-3">
                    <div className="font-bold text-[#0B1A2E]">{e.degree || e.subject}</div>
                    {e.subject && e.degree && <div className="text-slate-600">{e.subject}</div>}
                    <div className="text-slate-500">{[e.institution, e.year].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {member.appointments.length > 0 && (
            <div className="card-surface rounded-2xl p-5">
              <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1A2E]">
                <Briefcase className="h-4 w-4 text-[#06468F]" /> Academic Roles
              </h2>
              <ul className="mt-3 space-y-2.5 text-xs">
                {member.appointments.slice(0, 6).map((a, i) => (
                  <li key={i}>
                    <div className="font-semibold text-[#0B1A2E]">{a.designation}</div>
                    <div className="text-slate-500">{[a.organization, a.period].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        <section className="space-y-6 lg:col-span-8">
          {member.bio && (
            <div className="card-surface rounded-2xl p-6">
              <h2 className="font-display text-base font-bold text-[#0B1A2E]">Biography</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{member.bio}</p>
            </div>
          )}

          <div className="card-surface overflow-hidden rounded-2xl">
            <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50/70 px-4 pt-3">
              {[
                { key: "journal", label: `Journals (${memberPubs.journal.length})` },
                { key: "conference", label: `Conferences (${memberPubs.conference.length})` },
                { key: "book", label: `Books (${memberPubs.book.length})` },
                { key: "patent", label: `Patents (${memberPubs.patent.length})` },
                { key: "projects", label: `Projects & Theses (${memberProjects.funded.length + memberProjects.theses.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key as typeof tab)}
                  className={`rounded-t-lg px-3.5 py-2 text-xs font-semibold transition ${
                    tab === t.key
                      ? "border border-b-white border-slate-200 bg-white text-[#06468F] -mb-px"
                      : "text-slate-600 hover:text-[#0B1A2E]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {tab === "projects" ? (
                memberProjects.funded.length + memberProjects.theses.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">No funded projects or theses listed for this profile yet.</p>
                ) : (
                  <div className="space-y-3">
                    {memberProjects.funded.map((p) => (
                      <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                        <span className="rounded bg-[#06468F]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#06468F]">
                          Funded Project
                        </span>
                        <h3 className="mt-1.5 font-display text-sm font-bold text-[#0B1A2E]">{p.title}</h3>
                        {(p.startedOn || p.endingOn) && (
                          <p className="mt-1 text-xs text-slate-500">{p.startedOn} {p.endingOn ? `→ ${p.endingOn}` : ""}</p>
                        )}
                      </div>
                    ))}
                    {memberProjects.theses.map((th) => (
                      <div key={th.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                          Supervised Thesis · {th.program}
                        </span>
                        <h3 className="mt-1.5 font-display text-sm font-bold text-[#0B1A2E]">{th.title}</h3>
                        {th.members.length > 0 && (
                          <p className="mt-1 text-xs text-slate-500">Students: {th.members.join(", ")}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : activeList.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No {tab} records listed on this JUST profile yet.</p>
              ) : (
                <div className="space-y-3">
                  {activeList.map((p) => {
                    const savedPaper = isPaperSaved(p.id);
                    return (
                      <article key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#BDD7F0]">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {p.year && <span className="rounded bg-[#06468F]/10 px-2 py-0.5 font-bold text-[#06468F]">{p.year}</span>}
                          {p.venue && <span className="font-medium text-slate-600">{p.venue}</span>}
                        </div>
                        <h3 className="mt-1.5 font-display text-sm font-bold leading-snug text-[#0B1A2E]">
                          {p.link ? (
                            <a href={p.link} target="_blank" rel="noreferrer" className="hover:text-[#06468F] hover:underline">
                              {p.title}
                            </a>
                          ) : (
                            p.title
                          )}
                        </h3>
                        {p.authors && <p className="mt-1 text-xs text-slate-500">{p.authors}</p>}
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
                              savedPaper ? "border-[#06468F] bg-[#06468F] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-[#06468F]/40"
                            }`}
                          >
                            {savedPaper ? <BookmarkCheck className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                            {savedPaper ? "Saved" : "Save"}
                          </button>
                          {p.link && (
                            <a href={p.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#06468F] hover:bg-[#EDF5FD]">
                              Open <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <FloatingCompareBar faculty={allFaculty} />
      <CitationModal item={citeItem} onClose={() => setCiteItem(null)} />
    </div>
  );
};
