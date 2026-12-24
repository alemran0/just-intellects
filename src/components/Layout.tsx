import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bookmark,
  BookOpen,
  Building2,
  Compass,
  ExternalLink,
  FileEdit,
  FlaskConical,
  GraduationCap,
  Landmark,
  Menu,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { usePlanner } from "../context/PlannerContext";
import { getFaculty, getGaps, getOverview, getPublicationsRecent } from "../lib/data";
import { copyToClipboard } from "../lib/utils";
import type { FacultyMember, OverviewData, Publication, ThesisGap } from "../types";

const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/faculty", label: "Faculty" },
  { to: "/papers", label: "Papers" },
  { to: "/domains", label: "Domains" },
  { to: "/gaps", label: "Thesis Gaps" },
  { to: "/departments", label: "Departments" },
  { to: "/campus", label: "Campus" },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { totalSavedCount, compareUsernames, openCorrectionModal } = usePlanner();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((s) => !s);
      } else if (e.key === "/" && !isTypingTarget(e.target)) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0B1A2E]">
      {/* Thin signature 4-bar Odommo '71 accent strip */}
      <div className="just-stripe h-1 w-full no-print" />

      <header className="sticky top-0 z-40 border-b border-slate-200/85 bg-white/90 backdrop-blur-md no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5 group">
            <span className="grid h-8 w-8 grid-cols-4 gap-[2px] overflow-hidden rounded-lg p-[3px] bg-slate-100 ring-1 ring-slate-200 group-hover:ring-[#06468F]/40 transition">
              <span className="rounded-[2px] bg-[#06468F]" />
              <span className="rounded-[2px] bg-[#045CA6]" />
              <span className="rounded-[2px] bg-[#4CA9F0]" />
              <span className="rounded-[2px] bg-[#C7E3FB]" />
            </span>
            <div className="leading-tight">
              <div className="font-display text-sm font-extrabold tracking-tight text-[#0B1A2E]">
                JUST <span className="text-[#06468F]">ResearchBrain</span>
              </div>
              <div className="text-[10px] font-medium text-slate-500">
                Jashore Univ. of Science &amp; Tech.
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                    isActive
                      ? "bg-[#06468F]/10 text-[#06468F]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1A2E]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/90 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-[#06468F]/35 hover:bg-white hover:text-[#06468F]"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 xl:inline">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/planner"
              className="relative inline-flex items-center gap-1.5 rounded-lg bg-[#06468F] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#053875]"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Planner</span>
              {(totalSavedCount > 0 || compareUsernames.length > 0) && (
                <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4CA9F0] px-1 text-[10px] font-bold text-[#0B1A2E]">
                  {totalSavedCount + compareUsernames.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="inline-flex rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
            <nav className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive ? "bg-[#06468F]/10 text-[#06468F]" : "text-slate-700 hover:bg-slate-100"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/planner"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? "bg-[#06468F]/10 text-[#06468F]" : "text-slate-700 hover:bg-slate-100"
                  }`
                }
              >
                Planner &amp; Compare
              </NavLink>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-white no-print">
        <div className="just-stripe h-1 w-full opacity-80" />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 grid-cols-4 gap-[2px] rounded-md bg-slate-100 p-[2px] ring-1 ring-slate-200">
                  <span className="rounded-[1px] bg-[#06468F]" />
                  <span className="rounded-[1px] bg-[#045CA6]" />
                  <span className="rounded-[1px] bg-[#4CA9F0]" />
                  <span className="rounded-[1px] bg-[#C7E3FB]" />
                </span>
                <span className="font-display text-base font-extrabold text-[#0B1A2E]">
                  JUST <span className="text-[#06468F]">ResearchBrain</span>
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                An independent student-native research discovery and institutional directory for{" "}
                <strong className="text-[#0B1A2E]">
                  Jashore University of Science and Technology
                </strong>
                . Built from live public records at{" "}
                <a
                  href="https://just.edu.bd/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#06468F] hover:underline"
                >
                  just.edu.bd
                </a>{" "}
                and OpenAlex bibliometrics.
              </p>
              <button
                type="button"
                onClick={() => openCorrectionModal("")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#06468F]/40 hover:text-[#06468F]"
              >
                <FileEdit className="h-3.5 w-3.5" />
                Request profile update / correction
              </button>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Research Explorer
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link to="/faculty" className="hover:text-[#06468F]">Faculty &amp; Supervisors</Link></li>
                <li><Link to="/papers" className="hover:text-[#06468F]">Indexed Papers &amp; Books</Link></li>
                <li><Link to="/domains" className="hover:text-[#06468F]">Research Domains &amp; Trends</Link></li>
                <li><Link to="/gaps" className="hover:text-[#06468F]">Open Thesis Gaps</Link></li>
                <li><Link to="/planner" className="hover:text-[#06468F]">Topic Matcher &amp; Compare</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                University
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li><Link to="/departments" className="hover:text-[#06468F]">Faculties &amp; Depts</Link></li>
                <li><Link to="/departments?tab=labs" className="hover:text-[#06468F]">Research Labs</Link></li>
                <li><Link to="/campus" className="hover:text-[#06468F]">Offices &amp; Halls</Link></li>
                <li><Link to="/campus?tab=notices" className="hover:text-[#06468F]">Notices &amp; Events</Link></li>
                <li><Link to="/campus?tab=calendar" className="hover:text-[#06468F]">Academic Calendar</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Official JUST Portals
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {[
                  { label: "Admission Portal", href: "https://admission.just.edu.bd/" },
                  { label: "JUST LMS", href: "https://lms.just.edu.bd/login/" },
                  { label: "Controller of Exams", href: "http://exam.just.edu.bd/" },
                  { label: "Vehicle Tracking (VTS)", href: "https://vts.just.edu.bd/" },
                  { label: "Alumni Portal", href: "https://alumni.just.edu.bd/" },
                ].map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#06468F]"
                    >
                      {l.label}
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p>
                Jashore-7408, Khulna Division, Bangladesh · Established January 25, 2007 · Monument:{" "}
                <span className="text-slate-700">Odommo &apos;71</span>
              </p>
              <p className="text-slate-600">
                Developed by{" "}
                <span className="font-bold tracking-wide text-[#06468F]">MALEK AHMED</span>
                {" & "}
                <span className="font-bold tracking-wide text-[#06468F]">AL EMRAN</span>
              </p>
            </div>
            <p className="shrink-0">
              Data sourced from public <code className="text-[11px]">api.v2.just.edu.bd</code> &amp;{" "}
              <code className="text-[11px]">OpenAlex</code> (I923003605).
            </p>
          </div>
        </div>
      </footer>

      {searchOpen && <GlobalSearchModal onClose={() => setSearchOpen(false)} />}
      <CorrectionModal />
    </div>
  );
};

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
}

const GlobalSearchModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [pubs, setPubs] = useState<Publication[]>([]);
  const [gaps, setGaps] = useState<ThesisGap[]>([]);

  useEffect(() => {
    Promise.all([getFaculty(), getOverview(), getPublicationsRecent(), getGaps()]).then(
      ([f, o, p, g]) => {
        setFaculty(f);
        setOverview(o);
        setPubs(p);
        setGaps(g);
      }
    );
  }, []);

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) {
      return {
        faculty: faculty.slice(0, 4),
        depts: (overview?.departments ?? []).slice(0, 4),
        gaps: gaps.slice(0, 3),
        pubs: [],
      };
    }
    return {
      faculty: faculty
        .filter((f) =>
          `${f.name} ${f.deptName} ${f.deptAbbr} ${f.researchInterests.join(" ")} ${f.designation}`
            .toLowerCase()
            .includes(q)
        )
        .slice(0, 6),
      depts: (overview?.departments ?? [])
        .filter((d) => `${d.name} ${d.abbr} ${d.facultyName}`.toLowerCase().includes(q))
        .slice(0, 5),
      gaps: gaps
        .filter((g) => `${g.title} ${g.domain} ${g.keywords.join(" ")}`.toLowerCase().includes(q))
        .slice(0, 4),
      pubs: pubs
        .filter((p) => `${p.title} ${p.venue} ${p.teacherName} ${p.deptAbbr}`.toLowerCase().includes(q))
        .slice(0, 5),
    };
  }, [q, faculty, overview, pubs, gaps]);

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B1A2E]/50 px-4 pt-[10vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-[#06468F]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search faculty, departments, research interests, papers, thesis gaps…"
            className="w-full bg-transparent text-sm text-[#0B1A2E] outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 hover:bg-slate-50"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-3 space-y-4">
          {results.faculty.length > 0 && (
            <div>
              <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Faculty &amp; Supervisors
              </div>
              {results.faculty.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => go(`/faculty/${f.username}`)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-[#06468F]/6"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Users className="h-4 w-4 shrink-0 text-[#06468F]" />
                    <div className="truncate">
                      <span className="font-semibold text-[#0B1A2E]">{f.name}</span>
                      <span className="ml-2 text-xs text-slate-500">{f.deptAbbr}</span>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{f.designation}</span>
                </button>
              ))}
            </div>
          )}

          {results.depts.length > 0 && (
            <div>
              <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Departments
              </div>
              {results.depts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => go(`/departments/${d.slug}`)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-[#06468F]/6"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Building2 className="h-4 w-4 shrink-0 text-[#045CA6]" />
                    <span className="truncate font-medium text-[#0B1A2E]">{d.name}</span>
                  </div>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {d.abbr}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.gaps.length > 0 && (
            <div>
              <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Open Thesis Gaps
              </div>
              {results.gaps.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => go(`/gaps?focus=${g.id}`)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-[#06468F]/6"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#4CA9F0]" />
                  <span className="truncate font-medium text-[#0B1A2E]">{g.title}</span>
                </button>
              ))}
            </div>
          )}

          {results.pubs.length > 0 && (
            <div>
              <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Recent Indexed Papers
              </div>
              {results.pubs.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(`/papers?q=${encodeURIComponent(query)}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-[#06468F]/6"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate text-slate-800">{p.title}</span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{p.year ?? ""}</span>
                </button>
              ))}
            </div>
          )}

          {q &&
            !results.faculty.length &&
            !results.depts.length &&
            !results.gaps.length &&
            !results.pubs.length && (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-slate-600">No instant matches for “{query}”.</p>
                <button
                  type="button"
                  onClick={() => go(`/planner?match=${encodeURIComponent(query)}`)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#06468F] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Run Smart Topic Matcher
                </button>
              </div>
            )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><GraduationCap className="h-3 w-3" /> 38 Depts</span>
            <span className="inline-flex items-center gap-1"><FlaskConical className="h-3 w-3" /> 105+ Labs</span>
            <span className="inline-flex items-center gap-1"><Landmark className="h-3 w-3" /> 6 Halls</span>
          </div>
          {q && (
            <button
              type="button"
              onClick={() => go(`/planner?match=${encodeURIComponent(query)}`)}
              className="font-semibold text-[#06468F] hover:underline"
            >
              Match supervisors for “{query}” →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const CorrectionModal: React.FC = () => {
  const { correctionModalOpen, correctionTarget, closeCorrectionModal } = usePlanner();
  const [name, setName] = useState("");
  const [dept, setDept] = useState("");
  const [email, setEmail] = useState("");
  const [scholar, setScholar] = useState("");
  const [details, setDetails] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (correctionModalOpen) {
      setName(correctionTarget);
      setCopied(false);
    }
  }, [correctionModalOpen, correctionTarget]);

  if (!correctionModalOpen) return null;

  const payload = JSON.stringify(
    {
      type: "profile-correction-request",
      target: name,
      department: dept,
      institutionalEmail: email,
      googleScholarOrOrcid: scholar,
      details,
      submittedAt: new Date().toISOString(),
    },
    null,
    2
  );

  const handleCopy = async () => {
    const ok = await copyToClipboard(payload);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1A2E]/60 p-4 backdrop-blur-sm"
      onClick={closeCorrectionModal}
      role="dialog"
      aria-modal="true"
      aria-label="Profile correction request"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="just-stripe h-1.5 w-full" />
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0B1A2E]">
                Claim or Update a Profile
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Faculty records sync from <code className="text-[11px]">just.edu.bd</code>. Prepare a structured correction payload to share with your department web admin or portal maintainer.
              </p>
            </div>
            <button
              type="button"
              onClick={closeCorrectionModal}
              className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Faculty / Record Name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#06468F]"
                  placeholder="Dr. ..."
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Department</span>
                <input
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#06468F]"
                  placeholder="CSE, PHY, MB..."
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">@just.edu.bd Email</span>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#06468F]"
                  placeholder="name@just.edu.bd"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Scholar / ORCID URL</span>
                <input
                  value={scholar}
                  onChange={(e) => setScholar(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#06468F]"
                  placeholder="https://scholar.google.com/..."
                />
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Correction Details</span>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#06468F]"
                placeholder="Missing paper DOIs, updated designation, research interests, or lab affiliation..."
              />
            </label>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeCorrectionModal}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg bg-[#06468F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#053875]"
            >
              {copied ? "Copied JSON Payload ✓" : "Copy Correction Request JSON"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
