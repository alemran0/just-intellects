import React, { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Info, Layers, X } from "lucide-react";
import type { OverviewData } from "../types";

interface Props {
  odommo?: OverviewData["odommo71"];
  variant?: "hero" | "card";
}

export const OdommoHero3D: React.FC<Props> = ({ odommo, variant = "hero" }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0, scroll: 0 });
  const currentRef = useRef({ x: 0, y: 0, scroll: 0 });
  const rafRef = useRef<number | null>(null);

  const [depthEnabled, setDepthEnabled] = useState(true);
  const [showPoster, setShowPoster] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);

  const [barsEl, setBarsEl] = useState<HTMLImageElement | null>(null);
  const [lettersEl, setLettersEl] = useState<HTMLImageElement | null>(null);
  const [treesEl, setTreesEl] = useState<HTMLImageElement | null>(null);
  const [sculpEl, setSculpEl] = useState<HTMLImageElement | null>(null);
  const [cardEl, setCardEl] = useState<HTMLDivElement | null>(null);
  const [sheenEl, setSheenEl] = useState<HTMLDivElement | null>(null);
  const [haloEl, setHaloEl] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDepthEnabled(false);
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = Math.min(window.scrollY, 800) / 800;
      targetRef.current.scroll = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const tick = () => {
      const t = targetRef.current;
      const c = currentRef.current;
      c.x += (t.x - c.x) * 0.085;
      c.y += (t.y - c.y) * 0.085;
      c.scroll += (t.scroll - c.scroll) * 0.1;

      if (cardEl && barsEl && lettersEl && treesEl && sculpEl) {
        if (!depthEnabled || showPoster) {
          cardEl.style.transform = "rotateX(0deg) rotateY(0deg)";
          barsEl.style.transform = "translate3d(0,0,0) scale(1)";
          lettersEl.style.transform = "translate3d(0,0,0) scale(1)";
          treesEl.style.transform = "translate3d(0,0,0) scale(1)";
          sculpEl.style.transform = "translate3d(0,0,0) scale(1)";
          sculpEl.style.filter =
            "drop-shadow(0 16px 24px rgba(6, 30, 62, 0.28)) drop-shadow(0 2px 5px rgba(11, 26, 46, 0.20))";
        } else {
          const rx = -c.y * 8;
          const ry = c.x * 11;
          const sc = c.scroll;

          cardEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

          // Deep, crisp architectural Z-plane separation across the full monument height
          barsEl.style.transform = `translate3d(${(c.x * -18).toFixed(1)}px, ${(c.y * -10 + sc * 32).toFixed(1)}px, -64px) scale(1.035)`;
          lettersEl.style.transform = `translate3d(${(c.x * -7).toFixed(1)}px, ${(c.y * -4 + sc * 15).toFixed(1)}px, -20px) scale(1.018)`;
          treesEl.style.transform = `translate3d(${(c.x * 7).toFixed(1)}px, ${(c.y * 4 - sc * 8).toFixed(1)}px, 22px) scale(1.008)`;
          sculpEl.style.transform = `translate3d(${(c.x * 22).toFixed(1)}px, ${(c.y * 12 - sc * 26).toFixed(1)}px, 72px) scale(1.015)`;

          const sx = (-c.x * 24).toFixed(1);
          const sy = (18 - c.y * 12).toFixed(1);
          sculpEl.style.filter = `drop-shadow(${sx}px ${sy}px 28px rgba(6, 30, 62, 0.38)) drop-shadow(0 3px 7px rgba(11, 26, 46, 0.26))`;

          if (sheenEl) {
            const gx = 50 + c.x * 42;
            const gy = 34 + c.y * 30;
            sheenEl.style.background = `radial-gradient(circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(255,255,255,0.48), rgba(255,255,255,0) 56%)`;
          }
          if (haloEl) {
            haloEl.style.transform = `translate3d(${(c.x * -24).toFixed(1)}px, ${(c.y * -14).toFixed(1)}px, -96px)`;
          }
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [depthEnabled, showPoster, cardEl, barsEl, lettersEl, treesEl, sculpEl, sheenEl, haloEl]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current || !depthEnabled || showPoster) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    targetRef.current.x = Math.max(-1, Math.min(1, nx));
    targetRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
  };

  const info = odommo ?? {
    name: "Odommo '71",
    year: 2013,
    sculptor: "Mozai Jibon Sofori",
    medium: "Cement & Brick",
    location: "In front of the Administrative Building, JUST Main Campus",
    height: "21 ft (~6.4 m) — symbolizes 21 February (Language Movement)",
    raft: "7 Banana Trees — symbolizes the historic 7 March Speech",
    base: "26 ft Hexagonal Base — symbolizes 26 March (Independence Day)",
    meaning:
      "Portrays a young male and female freedom fighter returning victorious on a makeshift raft (vela) propelled by bamboo poles, embodying the indomitable spirit of Bangladesh's 1971 Liberation War.",
  };

  const maxWidthClass =
    variant === "hero"
      ? "max-w-[400px] sm:max-w-[440px] lg:max-w-[465px]"
      : "max-w-[420px]";

  return (
    <>
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative mx-auto w-full select-none ${maxWidthClass}`}
        aria-label="Odommo '71 monument of Jashore University of Science and Technology"
      >
        {/* Atmospheric back halo & contact shadow grounding the monument on the horizon */}
        <div
          ref={setHaloEl}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(76,169,240,0.28)_0%,rgba(6,70,143,0.12)_45%,transparent_72%)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 left-1/2 h-12 w-[88%] -translate-x-1/2 rounded-full bg-[#06468F]/24 blur-2xl"
        />

        {/* Monument Showcase Stage */}
        <div className="odommo-perspective relative aspect-[1106/1312] w-full">
          {showPoster ? (
            <div className="flex h-full w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xl">
              <img
                src="/odommo/full-poster.webp"
                alt="Odommo '71 full original artwork — Jashore University of Science and Technology"
                className="h-full w-full rounded-xl object-contain"
              />
            </div>
          ) : (
            <div
              ref={setCardEl}
              className={`odommo-preserve-3d relative h-full w-full ${depthEnabled ? "animate-float-slow" : ""}`}
            >
              {/* Layer 1 — Back: 4 vertical JUST blue bars (enhanced color depth) */}
              <img
                ref={setBarsEl}
                src="/odommo/layer-bars.webp"
                alt=""
                aria-hidden="true"
                className="odommo-layer"
                style={{
                  zIndex: 10,
                  filter: "drop-shadow(0 20px 30px rgba(6, 70, 143, 0.22))",
                }}
                draggable={false}
              />

              {/* Moving daylight specular sheen */}
              <div
                ref={setSheenEl}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl opacity-55 mix-blend-soft-light"
                style={{ zIndex: 15 }}
              />

              {/* Layer 2 — Mid-back: Bold distressed "JUST" letters */}
              <img
                ref={setLettersEl}
                src="/odommo/layer-letters.webp"
                alt=""
                aria-hidden="true"
                className="odommo-layer"
                style={{
                  zIndex: 20,
                  filter: "drop-shadow(0 10px 16px rgba(6, 30, 62, 0.30))",
                }}
                draggable={false}
              />

              {/* Layer 3 — Mid-front: Flanking campus trees & circular plaza rim */}
              <img
                ref={setTreesEl}
                src="/odommo/layer-trees.webp"
                alt=""
                aria-hidden="true"
                className="odommo-layer"
                style={{
                  zIndex: 30,
                  filter: "drop-shadow(0 6px 10px rgba(11, 26, 46, 0.18))",
                }}
                draggable={false}
              />

              {/* Layer 4 — Foreground hero: Odommo '71 monument + brick pedestal */}
              <img
                ref={setSculpEl}
                src="/odommo/layer-sculpture.webp"
                alt="Odommo '71 monument at Jashore University of Science and Technology"
                className="odommo-layer"
                style={{
                  zIndex: 40,
                  filter: "drop-shadow(0 18px 28px rgba(6, 30, 62, 0.38))",
                }}
                draggable={false}
              />
            </div>
          )}
        </div>

        {/* Minimal Integrated Caption & Controls */}
        <div className="relative z-20 mx-auto mt-3 flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-2 py-1 text-[11px] shadow-sm backdrop-blur-md">
          <button
            type="button"
            onClick={() => setStoryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold text-[#0B1A2E] transition hover:bg-slate-100 hover:text-[#06468F]"
          >
            <Info className="h-3 w-3 text-[#06468F]" />
            <span>{info.name} · {info.year}</span>
          </button>
          <span className="h-3 w-px bg-slate-200" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setShowPoster((p) => !p)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
              showPoster
                ? "bg-[#06468F] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
            title="Switch between 3D parallax monument and full original poster"
          >
            <ImageIcon className="h-3 w-3" />
            {showPoster ? "Poster" : "Original"}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowPoster(false);
              setDepthEnabled((d) => !d);
            }}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
              depthEnabled && !showPoster
                ? "bg-[#EDF5FD] text-[#06468F]"
                : "text-slate-600 hover:bg-slate-100"
            }`}
            title="Toggle 3D parallax depth effect"
          >
            <Layers className="h-3 w-3" />
            {depthEnabled && !showPoster ? "3D Depth" : "Flat"}
          </button>
        </div>
      </div>

      {/* Odommo '71 Monument Story Modal (English Only) */}
      {storyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1A2E]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="About Odommo '71 Monument"
          onClick={() => setStoryOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="just-stripe h-1.5 w-full" />
            <button
              type="button"
              onClick={() => setStoryOpen(false)}
              className="absolute right-4 top-4 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-[#0B1A2E]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid gap-6 p-6 md:grid-cols-12 md:p-8">
              <div className="md:col-span-5">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] p-2">
                  <img
                    src="/odommo/full-poster.webp"
                    alt="Odommo '71 artwork — Jashore University of Science and Technology"
                    className="h-auto w-full rounded-lg object-contain"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between md:col-span-7">
                <div>
                  <span className="inline-block rounded-full bg-[#06468F]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#06468F]">
                    Campus Heritage · {info.year}
                  </span>
                  <h2 className="mt-2.5 font-display text-2xl font-extrabold text-[#0B1A2E]">
                    {info.name} Monument
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Sculptor: <strong className="text-slate-700">{info.sculptor}</strong> · {info.medium}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700">{info.meaning}</p>

                  <div className="mt-5 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Symbolism of Dimensions
                    </h3>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-700">
                      <span className="font-bold text-[#06468F]">7</span> — {info.raft}
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-700">
                      <span className="font-bold text-[#045CA6]">21</span> — {info.height}
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-700">
                      <span className="font-bold text-[#0B1A2E]">26</span> — {info.base}
                    </div>
                  </div>
                </div>

                <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Location: {info.location}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
