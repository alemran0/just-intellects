import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Compass,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Landmark,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { OdommoHero3D } from "../components/OdommoHero3D";
import { ErrorState, FacultyAvatar, LoadingState } from "../components/SharedUI";
import { getCampus, getFaculty, getOpenAlexWorks, getOverview } from "../lib/data";
import { formatCitations, formatDate, formatNumber, matchScore, totalOutputs } from "../lib/utils";
import type { CampusBundle, FacultyMember, OpenAlexWork, OverviewData } from "../types";

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [campus, setCampus] = useState<CampusBundle | null>(null);
  const [oaWorks, setOaWorks] = useState<OpenAlexWork[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    Promise.all([getOverview(), getCampus(), getOpenAlexWorks(), getFaculty()])
      .then(([o, c, w, f]) => {
        setOverview(o);
        setCampus(c);
        setOaWorks(w);
        setFaculty(f);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load data"));
  }, []);

  const topTrending = useMemo(() => {
    return oaWorks
      .filter((w) => w.year && w.year >= 2024 && !w.title.startsWith("Global burden"))
      .slice(0, 4);
  }, [oaWorks]);

  const facultyDeptsMap = useMemo(() => {
    const map = new Map<string, { depts: number; teachers: number; papers: number }>();
    for (const d of overview?.departments ?? []) {
      const cur = map.get(d.facultyId) ?? { depts: 0, teachers: 0, papers: 0 };
      cur.depts += 1;
      cur.teachers += d.facultyCount;
      cur.papers += d.journalCount + d.conferenceCount + d.bookCount;
      map.set(d.facultyId, cur);
    }
    return map;
  }, [overview]);

  const liveMatches = useMemo(() => {
    const q = searchInput.trim();
    if (!q || q.length < 2) return [];
    return faculty
      .map((f) => {
        const res = matchScore(q, [
          f.researchInterests.join(" "),
          f.name,
          `${f.deptAbbr} ${f.deptName}`,
          f.bio,
          f.qualification,
        ]);
        const boost = Math.min(2, Math.floor(totalOutputs(f) / 20));
        return { f, score: res.score > 0 ? res.score + boost : 0, terms: res.matchedTerms };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (b.f.citations || 0) - (a.f.citations || 0))
      .slice(0, 5);
  }, [searchInput, faculty]);

  if (error) return <ErrorState message={error} />;
  if (!overview || !campus) {
    return <LoadingState label="Loading Jashore University of Science and Technology…" />;
  }

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    const q = searchInput.trim();
    if (!q) {
      navigate("/planner?tab=matcher");
      return;
    }
    navigate(`/planner?tab=matcher&match=${encodeURIComponent(q)}`);
  };

  const lc = overview.liveCounts;
  const oa = overview.openalex;
  const recentNotices = campus.notices.slice(0, 5);
  const upcomingEvents = campus.events.slice(0, 3);
  const chartYears = oa.countsByYear.filter((y) => y.year >= 2015);
  const topTopics = oa.topics.slice(0, 8).map((t) => ({
    name: t.name.length > 26 ? t.name.slice(0, 24) + "…" : t.name,
    fullName: t.name,
    count: t.count,
  }));

  return (
    <div className="bg-[#F8FAFC]">
      {/* Live English University Ticker */}
      {overview.ticker.length > 0 && (
        <div className="border-b border-[#D6EAFC] bg-[#EDF5FD] text-xs">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#06468F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Bell className="h-3 w-3" /> Latest
            </span>
            <a
              href={overview.ticker[0].link || "https://just.edu.bd/notices"}
              target="_blank"
              rel="noreferrer"
              className="truncate font-medium text-[#0B1A2E] hover:text-[#06468F] hover:underline"
            >
              {overview.ticker[0].title}
            </a>
            <Link
              to="/campus?tab=notices"
              className="ml-auto shrink-0 font-semibold text-[#06468F] hover:underline"
            >
              All notices →
            </Link>
          </div>
        </div>
      )}

      {/* UNIFIED, BALANCED FULL-WIDTH HERO WITH ODOMMO '71 */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-[linear-gradient(135deg,#FFFFFF_0%,#F6FAFE_48%,#E9F2FC_100%)]">
        {/* Soft continuous atmospheric glow (zero harsh split seam) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_70%_at_76%_50%,rgba(76,169,240,0.18),transparent_68%),radial-gradient(ellipse_45%_55%_at_18%_18%,rgba(6,70,143,0.05),transparent_65%)]"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-12 lg:px-8">
          {/* Left column (7/12): Crisp balanced typography + Live Find Supervisor search */}
          <div className="animate-fade-up lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#06468F]/20 bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#06468F] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#045CA6]" />
              <span>Jashore University of Science and Technology</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">Est. 2007</span>
            </div>

            <h1 className="mt-5 font-display text-[36px] font-extrabold leading-[1.09] tracking-tight text-[#0B1A2E] sm:text-5xl lg:text-[52px]">
              Research intelligence
              <br />
              <span className="text-[#06468F]">&amp; campus brain</span> for{" "}
              <span className="relative inline-block">
                JUST
                <span className="absolute -bottom-1.5 left-0 h-1.5 w-full rounded-full just-stripe opacity-95" />
              </span>
            </h1>

            <p className="mt-5 max-w-[540px] text-[15px] leading-relaxed text-slate-600 sm:text-[17px]">
              Explore every department, faculty supervisor, verified citation count, indexed paper,
              funded project, lab, and open thesis gap in one clean workspace built for students.
            </p>

            {/* Instant Smart Search + Live Preview Dropdown */}
            <div className="relative z-30 mt-7 max-w-[560px]">
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-[#06468F]/10 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 px-2.5">
                  <Search className="h-5 w-5 shrink-0 text-[#06468F]" />
                  <input
                    value={searchInput}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Topic or name: AI, solar, AMR, water…"
                    className="w-full bg-transparent py-2 text-sm text-[#0B1A2E] outline-none placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#06468F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#053875]"
                >
                  <Compass className="h-4 w-4" />
                  Find Supervisors
                </button>
              </form>

              {searchFocused && searchInput.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-[calc(100%+8px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                  {liveMatches.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {liveMatches.map(({ f, terms }) => (
                        <Link
                          key={f.id}
                          to={`/faculty/${f.username}`}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-[#EDF5FD]/70"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FacultyAvatar name={f.name} src={f.image} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-[#0B1A2E]">{f.name}</div>
                              <div className="truncate text-[11px] text-slate-500">
                                {f.deptAbbr} · {f.designation}
                                {terms[0] ? ` · matched: ${terms[0]}` : ""}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right font-mono text-[11px]">
                            <div className="font-bold text-[#06468F]">
                              {f.citations != null ? `${formatCitations(f.citations)} cit.` : `${f.journalCount} J`}
                            </div>
                            {f.hIndex != null && (
                              <div className="text-[10px] text-slate-400">h={f.hIndex}</div>
                            )}
                          </div>
                        </Link>
                      ))}
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          navigate(`/planner?tab=matcher&match=${encodeURIComponent(searchInput.trim())}`);
                        }}
                        className="block w-full bg-slate-50 px-4 py-2.5 text-center text-xs font-bold text-[#06468F] hover:bg-[#EDF5FD]"
                      >
                        See full ranked matches, papers &amp; labs for &ldquo;{searchInput.trim()}&rdquo; →
                      </button>
                    </div>
                  ) : (
                    <div className="px-4 py-4 text-center text-xs text-slate-500">
                      Press Enter to run full publication &amp; lab search for &ldquo;{searchInput.trim()}&rdquo;.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick suggestion chips */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-slate-500">Popular:</span>
              {["AI", "medicinal plants", "aquaculture", "heavy metal", "perovskite"].map(
                (term) => (
                  <Link
                    key={term}
                    to={`/planner?tab=matcher&match=${encodeURIComponent(term)}`}
                    className="rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 font-medium text-slate-600 transition hover:border-[#06468F]/40 hover:text-[#06468F]"
                  >
                    {term}
                  </Link>
                )
              )}
            </div>

            {/* Primary CTA buttons */}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/faculty"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1A2E] shadow-sm transition hover:border-[#06468F]/40 hover:text-[#06468F]"
              >
                <Users className="h-4 w-4 text-[#06468F]" />
                Browse {lc.facultyProfiles} Faculty
              </Link>
              <Link
                to="/planner?tab=compare"
                className="inline-flex items-center gap-2 rounded-xl border border-[#4CA9F0]/45 bg-[#EDF5FD] px-4 py-2.5 text-sm font-semibold text-[#06468F] transition hover:bg-[#DCEBFA]"
              >
                <Sparkles className="h-4 w-4" />
                Compare Supervisors
              </Link>
              <Link
                to="/gaps"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1A2E] shadow-sm transition hover:border-[#06468F]/40 hover:text-[#06468F]"
              >
                <BookOpen className="h-4 w-4 text-[#045CA6]" />
                {lc.thesisGaps} Thesis Gaps
              </Link>
            </div>
          </div>

          {/* Right column (5/12): Enhanced Odommo '71 Monument Showcase */}
          <div className="lg:col-span-5">
            <OdommoHero3D odommo={overview.odommo71} variant="hero" />
          </div>
        </div>

        {/* Live Horizon Stats Ribbon */}
        <div className="relative z-10 border-t border-slate-200/80 bg-white/90 backdrop-blur-sm">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-100 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
            {[
              { label: "Faculties", value: lc.faculties, sub: `${lc.institutes} Institutes` },
              { label: "Departments", value: lc.departments, sub: `${lc.labs} Research Labs` },
              { label: "Faculty Profiles", value: lc.facultyProfiles, sub: "Citations Indexed" },
              { label: "Indexed Works", value: formatNumber(oa.worksCount), sub: `${oa.oaPercent}% Open Access` },
              { label: "Total Citations", value: formatNumber(oa.citedByCount), sub: `h-index ${oa.hIndex}` },
              { label: "Funded Projects", value: lc.fundedProjects, sub: `${lc.theses} Theses` },
            ].map((stat) => (
              <div key={stat.label} className="px-4 py-4 text-center sm:px-6">
                <div className="font-display text-2xl font-extrabold tracking-tight text-[#06468F]">
                  {stat.value}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#0B1A2E]">{stat.label}</div>
                <div className="text-[11px] text-slate-500">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESEARCH DISCOVERY HUB TILES */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#06468F]">
            Built for JUST Students &amp; Researchers
          </span>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0B1A2E] sm:text-3xl">
            Explore the complete academic ecosystem
          </h2>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              to: "/faculty",
              icon: Users,
              color: "bg-[#06468F]/10 text-[#06468F]",
              title: "Faculty & Supervisor Directory",
              desc: `Filter ${lc.facultyProfiles} professors and lecturers across 38 departments by citations, h-index, research topic, rank, and study leave.`,
              meta: `${lc.facultyProfiles} live profiles`,
            },
            {
              to: "/gaps",
              icon: Sparkles,
              color: "bg-[#4CA9F0]/15 text-[#045CA6]",
              title: "Open Thesis & Research Gaps",
              desc: "Curated B.Sc., M.Sc., and Ph.D. thesis directions grounded directly in JUST department strengths and recent publications.",
              meta: `${lc.thesisGaps} curated gaps`,
            },
            {
              to: "/papers",
              icon: BookOpen,
              color: "bg-[#045CA6]/10 text-[#045CA6]",
              title: "Indexed Papers, Books & Projects",
              desc: "Search JUST faculty journals, conferences, books, patents, OpenAlex high-impact works, and student theses with APA/BibTeX export.",
              meta: `${formatNumber(lc.journals + lc.conferences + lc.books)} JUST records`,
            },
            {
              to: "/domains",
              icon: TrendingUp,
              color: "bg-emerald-50 text-emerald-700",
              title: "Domains, Trends & Analytics",
              desc: "Interactive OpenAlex trends: yearly output, citation curve, open-access share, top venues, and global research collaborators.",
              meta: `h-index ${oa.hIndex} · i10 ${oa.i10Index}`,
            },
            {
              to: "/planner",
              icon: Compass,
              color: "bg-amber-50 text-amber-700",
              title: "Topic Matcher, Compare & Brief",
              desc: "Match your thesis idea to JUST supervisors, compare citations & outputs side-by-side (up to 4), and export a grounded proposal brief.",
              meta: "Instant & local",
            },
            {
              to: "/campus",
              icon: Landmark,
              color: "bg-slate-100 text-[#0B1A2E]",
              title: "Complete Campus Info Hub",
              desc: `Offices (${lc.offices}), 6 residential halls, institutes, research centers, 105 labs, clubs, English notices, calendar, and student portals.`,
              meta: "Updated from just.edu.bd",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="card-surface card-surface-hover group flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">{card.meta}</span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#0B1A2E] group-hover:text-[#06468F] transition">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F]">
                  Explore <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* RESEARCH PULSE CHARTS */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#06468F]">
                Live Bibliometrics · OpenAlex I923003605
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0B1A2E] sm:text-3xl">
                JUST research output &amp; impact pulse
              </h2>
            </div>
            <Link
              to="/domains"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0B1A2E] transition hover:border-[#06468F]/40 hover:text-[#06468F]"
            >
              Full analytics dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="card-surface rounded-2xl p-5 lg:col-span-7">
              <h3 className="font-display text-sm font-bold text-[#0B1A2E]">
                Indexed Publications &amp; Citations (2015–2026)
              </h3>
              <p className="text-xs text-slate-500">
                2-year mean citedness: <strong className="text-slate-700">{oa.twoYrMeanCitedness}</strong> · Open Access: <strong className="text-[#06468F]">{oa.oaPercent}%</strong>
              </p>
              <div className="mt-4 h-[265px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartYears} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="justBlueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06468F" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#06468F" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="justSkyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4CA9F0" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#4CA9F0" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E2E8F0",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Area type="monotone" dataKey="works" name="Total Works" stroke="#06468F" strokeWidth={2.5} fill="url(#justBlueGrad)" isAnimationActive={false} />
                    <Area type="monotone" dataKey="oaWorks" name="Open Access" stroke="#4CA9F0" strokeWidth={2} fill="url(#justSkyGrad)" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-surface rounded-2xl p-5 lg:col-span-5">
              <h3 className="font-display text-sm font-bold text-[#0B1A2E]">
                Top Research Topics
              </h3>
              <p className="text-xs text-slate-500">Highest-volume topics indexed on OpenAlex</p>
              <div className="mt-4 h-[265px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topTopics} layout="vertical" margin={{ top: 0, right: 16, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis type="category" dataKey="name" width={138} tick={{ fontSize: 10.5, fill: "#334155" }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E2E8F0", borderRadius: "10px", fontSize: "12px" }}
                      formatter={(val: number, _k: string, props: { payload?: { fullName?: string } }) => [
                        `${val} works`,
                        props?.payload?.fullName || "Works",
                      ]}
                    />
                    <Bar dataKey="count" fill="#045CA6" radius={[0, 6, 6, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8 FACULTIES OVERVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#06468F]">Academic Structure</span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0B1A2E] sm:text-3xl">
              8 Faculties · 38 Departments
            </h2>
          </div>
          <Link to="/departments" className="text-xs font-semibold text-[#06468F] hover:underline">
            View all departments, labs &amp; clubs →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {overview.faculties.map((fac, idx) => {
            const agg = facultyDeptsMap.get(fac.id) ?? { depts: 0, teachers: 0, papers: 0 };
            const barColors = ["bg-[#06468F]", "bg-[#045CA6]", "bg-[#4CA9F0]", "bg-[#1D73C4]"];
            return (
              <Link
                key={fac.id}
                to={`/departments?faculty=${fac.abbr}`}
                className="card-surface card-surface-hover group flex flex-col justify-between overflow-hidden rounded-2xl"
              >
                <div className={`h-1.5 w-full ${barColors[idx % barColors.length]}`} />
                <div className="flex-1 p-4 flex flex-col justify-between">
                  <div>
                    <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      {fac.abbr}
                    </span>
                    <h3 className="mt-2 font-display text-sm font-bold leading-snug text-[#0B1A2E] group-hover:text-[#06468F]">
                      {fac.name}
                    </h3>
                    {fac.dean && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Dean: <span className="font-medium text-slate-700">{fac.dean}</span>
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-600">
                    <span>{agg.depts} Depts</span>
                    <span>{agg.teachers} Faculty</span>
                    <span className="text-[#06468F]">{formatNumber(agg.papers)} Pubs</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HALL OF FAME + TRENDING PAPERS */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <Award className="h-4.5 w-4.5 text-amber-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Hall of Fame · JUST Pride
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#0B1A2E]">
              Recognized Faculty Laureates
            </h2>
            <div className="mt-4 space-y-3">
              {overview.hallOfFame.map((h) => (
                <div key={h.id} className="card-surface rounded-2xl p-4">
                  <div className="flex items-start gap-3.5">
                    <FacultyAvatar name={h.name} src={h.image} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#0B1A2E]">{h.name}</h3>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {h.achievements.map((a) => (
                          <span key={a} className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200">
                            {a}
                          </span>
                        ))}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{h.reason}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-[#06468F]/15 bg-[#EDF5FD]/70 p-4 text-xs leading-relaxed text-slate-700">
              <div className="flex items-center gap-2 font-bold text-[#06468F]">
                <FlaskConical className="h-4 w-4" />
                Campus Research Infrastructure
              </div>
              <p className="mt-1.5">
                {lc.labs} university &amp; departmental labs, {lc.researchCenters} specialized research centers,{" "}
                {lc.industryCollaborations} industrial collaborations, and {lc.clubs} student academic clubs.
              </p>
              <Link to="/departments?tab=labs" className="mt-2 inline-block font-semibold text-[#06468F] hover:underline">
                Explore all {lc.labs} labs →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#06468F]">
                  Recent High-Impact Research
                </span>
                <h2 className="mt-1 font-display text-xl font-extrabold text-[#0B1A2E]">
                  Latest OpenAlex Indexed Papers (2024–2026)
                </h2>
              </div>
              <Link to="/papers?source=openalex" className="text-xs font-semibold text-[#06468F] hover:underline">
                View all →
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {topTrending.map((w) => (
                <div key={w.id} className="card-surface card-surface-hover rounded-2xl p-4">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded bg-[#06468F]/10 px-2 py-0.5 font-semibold text-[#06468F]">
                      {w.year}
                    </span>
                    {w.isOA && (
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        Open Access
                      </span>
                    )}
                    {w.venue && <span className="truncate font-medium text-slate-500">{w.venue}</span>}
                    <span className="ml-auto font-mono text-[11px] font-semibold text-slate-700">
                      {formatNumber(w.citedBy)} citations
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-sm font-bold leading-snug text-[#0B1A2E]">
                    {w.doi ? (
                      <a href={`https://doi.org/${w.doi}`} target="_blank" rel="noreferrer" className="hover:text-[#06468F] hover:underline">
                        {w.title}
                      </a>
                    ) : (
                      w.title
                    )}
                  </h3>
                  {w.justAuthors.length > 0 && (
                    <p className="mt-1.5 text-xs text-slate-500">
                      JUST Authors: <span className="text-slate-700">{w.justAuthors.join(", ")}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* NOTICES, EVENTS & STUDENT PORTALS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface rounded-2xl p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1A2E]">
                <Bell className="h-4 w-4 text-[#06468F]" /> Latest Notices
              </h3>
              <Link to="/campus?tab=notices" className="text-xs font-semibold text-[#06468F] hover:underline">
                View all
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-slate-100">
              {recentNotices.map((n) => (
                <li key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <a href={n.file || "https://just.edu.bd/notices"} target="_blank" rel="noreferrer" className="text-sm font-medium leading-snug text-slate-800 hover:text-[#06468F] hover:underline">
                      {n.title}
                    </a>
                    {n.pinned && (
                      <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                        PIN
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">{formatDate(n.date)}</div>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-surface rounded-2xl p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1A2E]">
                <Calendar className="h-4 w-4 text-[#045CA6]" /> Events &amp; Conferences
              </h3>
              <Link to="/campus?tab=events" className="text-xs font-semibold text-[#06468F] hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {upcomingEvents.map((ev) => (
                <a
                  key={ev.id}
                  href={ev.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-[#06468F]/30 hover:bg-white"
                >
                  <div className="text-[11px] font-semibold text-[#06468F]">{formatDate(ev.date) || "JUST Campus"}</div>
                  <h4 className="mt-0.5 text-sm font-semibold leading-snug text-[#0B1A2E] line-clamp-2">{ev.title}</h4>
                  {ev.subtitle && <p className="mt-1 text-xs text-slate-500 line-clamp-2">{ev.subtitle}</p>}
                </a>
              ))}
            </div>
          </div>

          <div className="card-surface rounded-2xl p-5 lg:col-span-3">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1A2E]">
              <GraduationCap className="h-4 w-4 text-[#06468F]" /> Student Portals
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">Direct links to official JUST systems</p>
            <div className="mt-3.5 space-y-1.5">
              {overview.portals.slice(0, 8).map((p) => (
                <a
                  key={p.url}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#06468F]/35 hover:bg-white hover:text-[#06468F]"
                >
                  <span className="truncate">{p.name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                </a>
              ))}
            </div>
            <Link to="/campus" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F] hover:underline">
              <Building2 className="h-3.5 w-3.5" /> Offices, halls &amp; downloads →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
