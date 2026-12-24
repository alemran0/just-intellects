import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bell,
  Building,
  Calendar,
  Download,
  ExternalLink,
  Landmark,
  Newspaper,
  Search,
} from "lucide-react";
import { ErrorState, LoadingState, PageHeader } from "../components/SharedUI";
import { getCampus, getOverview } from "../lib/data";
import { formatDate } from "../lib/utils";
import type { CampusBundle, OverviewData } from "../types";

export const CampusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as
    | "overview"
    | "offices"
    | "halls"
    | "notices"
    | "events"
    | "calendar") || "overview";

  const [tab, setTab] = useState(initialTab);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [campus, setCampus] = useState<CampusBundle | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");

  useEffect(() => {
    Promise.all([getOverview(), getCampus()])
      .then(([o, c]) => {
        setOverview(o);
        setCampus(c);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load campus data"));
  }, []);

  const filteredNotices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (campus?.notices ?? []).filter((n) => {
      if (tagFilter && !n.tags.some((t) => t.toLowerCase().includes(tagFilter))) return false;
      if (q && !n.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [campus, query, tagFilter]);

  if (error) return <ErrorState message={error} />;
  if (!overview || !campus) return <LoadingState label="Loading JUST campus hub…" />;

  const u = overview.university;
  const o71 = overview.odommo71;

  return (
    <div>
      <PageHeader
        eyebrow="Complete University Information Hub"
        title="JUST Campus, Offices & Notices"
        subtitle={`${u.name} · Established ${u.established} · ${u.location}`}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Nav Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { k: "overview", label: "About & Odommo '71" },
            { k: "offices", label: `Offices (${campus.offices.length})` },
            { k: "halls", label: `Residential Halls (${campus.halls.length})` },
            { k: "notices", label: `Notices (${campus.notices.length})` },
            { k: "events", label: `Events, Seminars & News` },
            { k: "calendar", label: `Calendar & Downloads` },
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

        {/* OVERVIEW / VISION & ODOMMO '71 */}
        {tab === "overview" && (
          <div className="mt-6 space-y-6">
            {/* Official University Facts */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {overview.stats.map((s) => (
                <div key={s.name} className="card-surface rounded-2xl p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {s.name}
                  </div>
                  <div className="mt-1 font-display text-base font-extrabold text-[#06468F]">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="card-surface rounded-2xl p-6 lg:col-span-7">
                <h2 className="font-display text-lg font-extrabold text-[#0B1A2E]">
                  Vision &amp; Mission
                </h2>
                {(() => {
                  const vm = u.visionMission || "";
                  const mIdx = vm.indexOf("Mission ");
                  if (vm.startsWith("Vision ") && mIdx > 10) {
                    const vision = vm.slice(7, mIdx).trim();
                    const mission = vm.slice(mIdx + 8).trim();
                    return (
                      <div className="mt-3 space-y-4 text-sm leading-relaxed text-slate-700">
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#06468F]">Vision</h3>
                          <p className="mt-1">{vision}</p>
                        </div>
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#045CA6]">Mission</h3>
                          <p className="mt-1">{mission}</p>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {vm || "To foster new ideas and innovation, creating enlightened and skilled professionals ready for global challenges."}
                    </p>
                  );
                })()}
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                  <div><strong>Degrees Offered:</strong> {u.degrees}</div>
                  <div className="mt-1"><strong>Campus Area:</strong> {u.area}</div>
                  <div className="mt-1"><strong>ROR Identifier:</strong> <a href={u.ror} target="_blank" rel="noreferrer" className="text-[#06468F] hover:underline">{u.ror}</a></div>
                </div>
              </div>

              <div className="card-surface overflow-hidden rounded-2xl lg:col-span-5">
                <div className="just-stripe h-1.5 w-full" />
                <div className="p-6">
                  <div className="flex gap-4">
                    <img
                      src="/odommo/full-poster.webp"
                      alt="Odommo '71 Monument"
                      className="h-36 w-auto rounded-lg border border-slate-200 object-contain bg-slate-50 p-1"
                    />
                    <div>
                      <span className="rounded bg-[#06468F]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#06468F]">
                        Iconic Monument · {o71.year}
                      </span>
                      <h3 className="mt-1.5 font-display text-base font-extrabold text-[#0B1A2E]">
                        {o71.name} Monument
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">Sculptor: {o71.sculptor}</p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{o71.meaning}</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-700">
                    <li><strong className="text-[#06468F]">7 Banana Trees:</strong> Historic 7 March Speech</li>
                    <li><strong className="text-[#045CA6]">21 ft Height:</strong> 21 February Language Movement</li>
                    <li><strong className="text-[#0B1A2E]">26 ft Base:</strong> 26 March Independence Day</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Official Student & Academic Portals */}
            <div className="card-surface rounded-2xl p-6">
              <h2 className="font-display text-base font-bold text-[#0B1A2E]">
                Official Digital Portals &amp; Services
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {overview.portals.map((p) => (
                  <a
                    key={p.url}
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-[#06468F]/40 hover:bg-white"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0B1A2E] group-hover:text-[#06468F]">
                      <span>{p.name}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{p.desc}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ADMINISTRATIVE OFFICES */}
        {tab === "offices" && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {campus.offices.map((o) => (
              <article key={o.id} className="card-surface flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-[#06468F]" />
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      {o.abbr}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-sm font-bold text-[#0B1A2E]">{o.name}</h3>
                  {o.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-4">
                      {o.description}
                    </p>
                  )}
                </div>
                {o.url && (
                  <a
                    href={o.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F] hover:underline"
                  >
                    Official office page <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </article>
            ))}
          </div>
        )}

        {/* RESIDENTIAL HALLS */}
        {tab === "halls" && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {campus.halls.map((h) => (
              <article key={h.id} className="card-surface overflow-hidden rounded-2xl">
                <div className="just-stripe h-1 w-full" />
                <div className="p-5">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-4.5 w-4.5 text-[#06468F]" />
                    <span className="rounded bg-[#06468F]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#06468F]">
                      {h.abbr}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-extrabold text-[#0B1A2E]">{h.name}</h3>
                  {h.messageTitle && (
                    <p className="mt-0.5 text-xs font-semibold text-[#045CA6]">{h.messageTitle}</p>
                  )}
                  {h.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-6">
                      {h.description}
                    </p>
                  )}
                  {h.url && (
                    <a
                      href={h.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#06468F] hover:underline"
                    >
                      Hall webpage <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* NOTICES */}
        {tab === "notices" && (
          <div className="mt-6">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notices…"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#06468F]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["", "job", "tender"].map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    onClick={() => setTagFilter(tg)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize ${
                      tagFilter === tg
                        ? "bg-[#06468F] text-white"
                        : "border border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {tg || "All Notices"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {filteredNotices.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/70">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <Bell className="h-3 w-3 text-[#06468F]" />
                      <span>{formatDate(n.date) || "Official Notice"}</span>
                      {n.pinned && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 font-bold text-amber-700">
                          PINNED
                        </span>
                      )}
                      {n.tags.map((t) => (
                        <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold capitalize">
                          {t}
                        </span>
                      ))}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#0B1A2E]">{n.title}</h3>
                  </div>
                  {n.file && (
                    <a
                      href={n.file}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#06468F] hover:border-[#06468F]/40 hover:bg-[#EDF5FD]"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EVENTS, SEMINARS & NEWS */}
        {tab === "events" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1A2E]">
                <Calendar className="h-4.5 w-4.5 text-[#06468F]" /> Events &amp; Conferences ({campus.events.length})
              </h2>
              {campus.events.slice(0, 20).map((ev) => (
                <article key={ev.id} className="card-surface rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-[#06468F]">{formatDate(ev.date)}</div>
                  <h3 className="mt-1 font-display text-sm font-bold text-[#0B1A2E]">
                    <a href={ev.url} target="_blank" rel="noreferrer" className="hover:text-[#06468F] hover:underline">
                      {ev.title}
                    </a>
                  </h3>
                  {ev.subtitle && <p className="mt-1 text-xs font-medium text-slate-600">{ev.subtitle}</p>}
                  {ev.summary && <p className="mt-1.5 text-xs text-slate-500 line-clamp-3">{ev.summary}</p>}
                </article>
              ))}
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0B1A2E]">
                  <Newspaper className="h-4.5 w-4.5 text-[#045CA6]" /> Campus News ({campus.news.length})
                </h2>
                <div className="mt-3 space-y-2.5">
                  {campus.news.slice(0, 12).map((nw) => (
                    <a
                      key={nw.id}
                      href={nw.url}
                      target="_blank"
                      rel="noreferrer"
                      className="card-surface block rounded-xl p-3.5 transition hover:border-[#06468F]/40"
                    >
                      <div className="text-[10.5px] font-semibold text-slate-400">{formatDate(nw.date)}</div>
                      <h3 className="mt-0.5 text-xs font-bold text-[#0B1A2E] line-clamp-2">{nw.title}</h3>
                    </a>
                  ))}
                </div>
              </div>

              <div className="card-surface rounded-2xl p-4">
                <h3 className="font-display text-sm font-bold text-[#0B1A2E]">
                  Seminars ({campus.seminars.length}) &amp; Workshops ({campus.workshops.length})
                </h3>
                <ul className="mt-3 divide-y divide-slate-100 text-xs">
                  {[...campus.seminars.slice(0, 6), ...campus.workshops.slice(0, 6)].map((sw) => (
                    <li key={sw.id} className="py-2">
                      <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#06468F]">
                        {sw.kind}
                      </span>
                      <span className="font-medium text-slate-800">{sw.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR & DOWNLOADS */}
        {tab === "calendar" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="card-surface rounded-2xl p-5 lg:col-span-6">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-[#0B1A2E]">
                <Calendar className="h-4.5 w-4.5 text-[#06468F]" /> Academic Calendar Milestones ({campus.calendar.length})
              </h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {campus.calendar.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="font-medium text-[#0B1A2E]">{c.title}</span>
                    <span className="shrink-0 rounded-lg bg-[#EDF5FD] px-2.5 py-1 font-mono text-xs font-semibold text-[#06468F]">
                      {formatDate(c.date)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-surface rounded-2xl p-5 lg:col-span-6">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-[#0B1A2E]">
                <Download className="h-4.5 w-4.5 text-[#045CA6]" /> Forms &amp; Downloads ({campus.downloads.length})
              </h2>
              <ul className="mt-4 divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1">
                {campus.downloads.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <span className="font-medium text-slate-800">{d.title}</span>
                    {d.file && (
                      <a
                        href={d.file}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-[#06468F] hover:bg-[#EDF5FD]"
                      >
                        Get <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
