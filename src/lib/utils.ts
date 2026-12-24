import type { FacultyMember, OpenAlexWork, Publication } from "../types";

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "0";
  return n.toLocaleString("en-US");
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function totalOutputs(f: FacultyMember): number {
  return (f.journalCount || 0) + (f.conferenceCount || 0) + (f.bookCount || 0) + (f.patentCount || 0);
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/\b(dr|prof|professor|md|mr|ms|mrs|engr|phd)\.?/gi, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function rankScore(designation: string): number {
  const d = designation.toLowerCase();
  if (d.includes("professor") && !d.includes("associate") && !d.includes("assistant")) return 4;
  if (d.includes("associate professor")) return 3;
  if (d.includes("assistant professor")) return 2;
  if (d.includes("lecturer")) return 1;
  return 0;
}

export function normalizeDesignation(designation: string): string {
  const d = designation.toLowerCase();
  if (d.includes("professor") && !d.includes("associate") && !d.includes("assistant")) return "Professor";
  if (d.includes("associate professor")) return "Associate Professor";
  if (d.includes("assistant professor")) return "Assistant Professor";
  if (d.includes("lecturer")) return "Lecturer";
  return designation || "Faculty Member";
}

export function formatCitationAPA(pub: Publication | OpenAlexWork): string {
  const authors = Array.isArray(pub.authors) ? pub.authors.join(", ") : pub.authors || "JUST Researcher";
  const year = pub.year ? `(${pub.year})` : "(n.d.)";
  const venue = pub.venue ? ` *${pub.venue}*.` : "";
  const doi = pub.doi ? ` https://doi.org/${pub.doi}` : "";
  return `${authors} ${year}. ${pub.title}.${venue}${doi}`.replace(/\*/g, "");
}

export function formatCitationBibtex(pub: Publication | OpenAlexWork): string {
  const key = (pub.title.split(/\s+/)[0] || "just").replace(/[^a-z0-9]/gi, "").toLowerCase() + (pub.year || "nd");
  const authors = Array.isArray(pub.authors) ? pub.authors.join(" and ") : pub.authors || "JUST Researcher";
  const entryType = "type" in pub && pub.type === "conference" ? "inproceedings" : "article";
  return `@${entryType}{${key},
  title={${pub.title}},
  author={${authors}},
  ${entryType === "inproceedings" ? "booktitle" : "journal"}={${pub.venue || "Jashore University of Science and Technology"}},
  year={${pub.year || ""}}${pub.doi ? `,\n  doi={${pub.doi}}` : ""}
}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }
}

const SYNONYMS: Record<string, string[]> = {
  ai: ["artificial intelligence", "machine learning", "deep learning", "neural network", "intelligent system"],
  ml: ["machine learning", "deep learning", "data mining", "classification", "prediction"],
  dl: ["deep learning", "cnn", "rnn", "transformer", "neural network"],
  nlp: ["natural language", "language model", "llm", "text mining", "sentiment"],
  llm: ["large language model", "natural language", "generative ai", "gpt", "transformer"],
  cv: ["computer vision", "image processing", "object detection", "segmentation", "medical imaging"],
  image: ["image processing", "computer vision", "segmentation", "imaging", "mri", "x-ray"],
  cyber: ["cybersecurity", "security", "cryptography", "privacy", "intrusion", "blockchain"],
  security: ["cybersecurity", "cryptography", "privacy", "network security", "authentication"],
  iot: ["internet of things", "embedded", "sensor network", "smart farming", "wireless sensor"],
  solar: ["photovoltaic", "perovskite", "solar cell", "renewable energy", "pv"],
  perovskite: ["perovskite", "photovoltaic", "solar cell", "thermoelectric", "dft", "bandgap"],
  battery: ["energy storage", "supercapacitor", "lithium", "electrochemical"],
  water: ["wastewater", "water quality", "pollution", "heavy metal", "arsenic", "adsorption", "biosorption"],
  wastewater: ["wastewater", "effluent", "dye", "adsorption", "biosorption", "photocatalysis", "heavy metal"],
  dye: ["dye", "textile", "decolorization", "photocatalysis", "adsorption", "reactive dye"],
  fish: ["fisheries", "aquaculture", "shrimp", "carp", "tilapia", "prawn", "marine"],
  shrimp: ["shrimp", "prawn", "aquaculture", "fisheries", "disease", "white spot"],
  amr: ["antimicrobial resistance", "antibiotic resistance", "multidrug", "resistant bacteria", "microbiology"],
  bacteria: ["bacteria", "microbiology", "antimicrobial", "antibiotic", "pathogen", "probiotic"],
  cancer: ["anticancer", "cancer", "tumor", "oncology", "cytotoxicity", "apoptosis"],
  drug: ["drug discovery", "pharmacology", "docking", "molecular dynamics", "medicinal", "phytochemical"],
  plant: ["medicinal plant", "phytochemical", "extract", "antioxidant", "botanical", "crop"],
  food: ["food", "nutrition", "nutrient", "preservation", "drying", "fortification", "fermentation"],
  climate: ["climate", "disaster", "salinity", "flood", "waterlogging", "coastal", "drought", "gis"],
  textile: ["textile", "fiber", "fabric", "dyeing", "yarn", "cotton", "apparel", "polymer"],
  polymer: ["polymer", "composite", "nanocomposite", "cellulose", "membrane", "hydrogel"],
  power: ["power system", "microgrid", "smart grid", "renewable", "voltage", "electric"],
  health: ["public health", "clinical", "medical", "epidemiology", "disease", "patient", "healthcare"],
  data: ["data science", "machine learning", "statistics", "big data", "analytics", "regression"],
  finance: ["finance", "banking", "stock", "fintech", "credit", "investment", "financial"],
};

const SHORT_ACRONYMS = new Set([
  "ai", "ml", "dl", "cv", "vr", "ar", "rf", "ev", "gis", "iot", "nlp", "llm", "dna", "rna",
  "pcr", "amr", "dft", "cnn", "rnn", "ecg", "eeg", "mri", "cse", "eee", "ipe", "pme", "che",
  "bme", "te", "mb", "fmb", "est", "nft", "fe", "cdm", "phy", "ais", "mgt", "fb", "mkt", "nhs",
]);

function matchesTerm(blob: string, term: string): boolean {
  if (!term) return false;
  if (term.length <= 3 || SHORT_ACRONYMS.has(term)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(blob);
  }
  // Allow simple plural / suffix stem tolerance for longer keywords
  const stem = term.length >= 6 ? term.replace(/(ies|ing|tion|ment|ness|ers?|es|s)$/i, "") : term;
  return blob.includes(term) || (stem.length >= 4 && blob.includes(stem));
}

export function matchScore(query: string, fields: string[]): { score: number; matchedTerms: string[] } {
  const raw = query.trim().toLowerCase();
  if (!raw) return { score: 0, matchedTerms: [] };

  const tokens = raw
    .split(/[^a-z0-9+#-]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  if (!tokens.length) return { score: 0, matchedTerms: [] };

  const loweredFields = fields.map((f) => (f || "").toLowerCase());
  const fullBlob = loweredFields.join(" ");
  const matched: string[] = [];
  let score = 0;

  // Exact full phrase boost (great for searching a full name or exact topic!)
  if (raw.length >= 4 && fullBlob.includes(raw)) {
    score += 12;
    matched.push(query.trim());
  }

  for (const tok of tokens) {
    let tokMatched = false;
    if (matchesTerm(fullBlob, tok)) {
      tokMatched = true;
      matched.push(tok);
      // Higher weight if primary field (interests/title/name) matches
      score += matchesTerm(loweredFields[0] || "", tok) ? 5 : matchesTerm(loweredFields[1] || "", tok) ? 3.5 : 2;
    }
    const syns = SYNONYMS[tok];
    if (syns) {
      let synHits = 0;
      for (const s of syns) {
        if (fullBlob.includes(s)) {
          synHits += 1;
          if (!tokMatched) {
            matched.push(s);
            tokMatched = true;
          }
          if (synHits >= 2) break;
        }
      }
      score += synHits * 2.5;
    }
  }
  return { score, matchedTerms: Array.from(new Set(matched)).slice(0, 6) };
}

export function formatCitations(n: number | null | undefined): string {
  if (n == null) return "—";
  return n.toLocaleString("en-US");
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "using", "into", "over",
  "about", "under", "want", "thesis", "research", "project", "study", "paper",
  "just", "bangladesh", "jashore", "university", "science", "technology", "find",
  "supervisor", "looking", "interested", "work", "on", "in", "of", "to", "a", "an",
]);

export function safeImageUrl(url: string | undefined): string {
  if (!url) return "";
  if (url.startsWith("https://static.just.edu.bd/")) return url;
  if (url.startsWith("https://") || url.startsWith("/")) return url;
  return "";
}
