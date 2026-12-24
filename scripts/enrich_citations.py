#!/usr/bin/env python3
"""
1) Fetch all OpenAlex authors affiliated with JUST (I923003605) and strictly
   match them to our 378 JUST faculty profiles to attach verified:
     - citations (cited_by_count)
     - hIndex (summary_stats.h_index)
     - i10Index (summary_stats.i10_index)
     - oaWorksCount (works_count)
     - openAlexId
     - orcid
     - citationMatchConfidence ("exact" | "high" | "none")
   Never invents fake citation numbers; unmatched faculty stay null.

2) Remove all Bengali-script text from public/data/*.json so the entire site
   renders in English only.
"""

from __future__ import annotations

import json
import re
import time
from collections import defaultdict
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "public" / "data"
JUST_OA_ID = "I923003605"
OA_HEADERS = {
    "User-Agent": "JUSTResearchBrain/1.1 (https://just.edu.bd; mailto:research@just-portal.local)"
}
BN_RE = re.compile(r"[\u0980-\u09FF]+")

TITLE_STOP = {
    "dr", "prof", "professor", "engr", "eng", "mr", "ms", "mrs", "phd", "ph", "d",
    "m", "sc", "bsc", "msc", "md", "mohammad", "mohammed", "muhammad", "mohd",
    "mst", "most", "sk", "sheikh", "sree", "sri", "late", "assoc", "asst",
}

DEPT_TOPIC_HINTS = {
    "CSE": {"computer", "software", "machine learning", "deep learning", "artificial intelligence", "neural", "network", "security", "image", "data", "algorithm", "iot", "vision", "nlp", "mining"},
    "EEE": {"electrical", "electronic", "power", "solar", "antenna", "control", "signal", "sensor", "energy", "circuit", "semiconductor", "microgrid", "photovoltaic", "optical", "wireless"},
    "IPE": {"industrial", "production", "manufacturing", "supply chain", "optimization", "ergonomics", "quality", "maintenance", "machining", "logistics", "sustainability"},
    "PME": {"petroleum", "mining", "reservoir", "geology", "drilling", "coal", "rock", "hydrocarbon", "gas", "energy", "mineral", "fluid"},
    "ChE": {"chemical", "polymer", "adsorption", "catalyst", "membrane", "wastewater", "reactor", "separation", "dye", "biofuel", "nanocomposite", "hydrogen"},
    "BME": {"biomedical", "medical", "biosensor", "eeg", "ecg", "imaging", "biomechanics", "prosthetic", "implant", "clinical", "health", "diagnostic"},
    "TE": {"textile", "fiber", "fabric", "dyeing", "yarn", "cotton", "garment", "apparel", "polymer", "knitting", "spinning", "color"},
    "MB": {"microbiology", "bacteria", "antibiotic", "antimicrobial", "virus", "pathogen", "genomics", "microbiome", "resistance", "pcr", "infection", "sars", "probiotic"},
    "FMB": {"fish", "fisheries", "aquaculture", "shrimp", "marine", "aquatic", "water", "carp", "tilapia", "prawn", "plankton", "biofloc", "nutrition"},
    "GEBT": {"genetic", "biotechnology", "gene", "dna", "protein", "bioinformatics", "molecular", "plant", "tissue", "crispr", "cancer", "docking", "drug"},
    "PHAR": {"pharmacy", "drug", "medicinal", "pharmacology", "phytochemical", "docking", "plant", "extract", "antioxidant", "anticancer", "cancer", "formulation", "tablet", "delivery"},
    "BMB": {"biochemistry", "molecular", "enzyme", "protein", "cell", "metabolism", "cancer", "oxidative", "gene", "docking", "drug", "diabetes"},
    "EST": {"environment", "pollution", "water", "heavy metal", "arsenic", "soil", "waste", "adsorption", "climate", "ecology", "air", "river", "toxicity", "salinity"},
    "NFT": {"food", "nutrition", "nutrient", "diet", "milk", "fruit", "vegetable", "antioxidant", "vitamin", "obesity", "health", "micronutrient", "malnutrition"},
    "FE": {"food", "drying", "processing", "packaging", "postharvest", "preservation", "fermentation", "thermal", "quality", "agro", "extraction"},
    "APPT": {"food", "agro", "processing", "drying", "packaging", "postharvest", "preservation", "fruit", "vegetable", "quality"},
    "CDM": {"climate", "disaster", "flood", "salinity", "drought", "coastal", "gis", "remote sensing", "hazard", "vulnerability", "adaptation", "cyclone"},
    "PHY": {"physics", "perovskite", "dft", "bandgap", "magnetic", "superconduct", "thermoelectric", "optical", "quantum", "condensed", "material", "solar", "crystal", "semiconductor", "nuclear"},
    "CHEM": {"chemistry", "synthesis", "catalyst", "adsorption", "organic", "inorganic", "electrochem", "nanoparticle", "complex", "photocatal", "dye", "spectroscopy", "polymer", "material"},
    "MATH": {"mathematics", "differential", "equation", "fluid", "nanofluid", "convection", "numerical", "algebra", "topology", "optimization", "fuzzy", "wave", "model", "heat transfer"},
    "ASDS": {"statistics", "data science", "regression", "bayesian", "survival", "epidemiology", "demography", "public health", "fertility", "health", "machine learning", "survey", "time series"},
    "AIS": {"accounting", "audit", "governance", "disclosure", "financial", "firm", "banking", "tax", "corporate", "esg", "performance"},
    "MGT": {"management", "human resource", "leadership", "organization", "employee", "entrepreneur", "governance", "business", "sustainability", "supply chain"},
    "FB": {"finance", "banking", "stock", "market", "credit", "investment", "economic", "fintech", "volatility", "risk", "bank", "financial"},
    "MKT": {"marketing", "consumer", "brand", "customer", "retail", "digital", "green", "service", "tourism", "behavior", "e-commerce"},
    "PESS": {"physical education", "sport", "exercise", "athlete", "fitness", "biomechanics", "training", "player", "rehabilitation", "body"},
    "PR": {"physiotherapy", "rehabilitation", "pain", "stroke", "musculoskeletal", "back pain", "exercise", "clinical", "therapy", "balance", "patient"},
    "NHS": {"nursing", "health", "patient", "clinical", "hospital", "care", "mental", "nurse", "maternal", "quality of life"},
    "ENG": {"english", "literature", "linguistics", "language", "literary", "teaching", "discourse", "novel", "poetry", "pedagogy"},
}


def strip_titles_and_normalize(name: str) -> tuple[str, list[str], str]:
    """Return (clean_full, core_tokens, full_tokens_joined) for robust academic name matching."""
    if not name:
        return "", [], ""
    s = name.lower()
    # Remove parenthetical notes like "(on leave)" or "(PhD)"
    s = re.sub(r"\([^)]*\)", " ", s)
    # Remove comma-suffixed credentials like ", phd", ", m.sc."
    s = re.sub(r",\s*(ph\.?\s*d\.?|m\.?\s*sc\.?|b\.?\s*sc\.?|engr\.?|frsc|fieee|mphil).*$", "", s, flags=re.I)
    s = s.replace("-", " ").replace(".", " ").replace(",", " ").replace("'", " ")
    raw_tokens = [t for t in re.split(r"\s+", s) if t and len(t) >= 1]
    # Expand common academic/Bangladeshi prefix variants
    normalized = []
    for t in raw_tokens:
        if t in {"mohammad", "mohammed", "muhammad", "muhammed", "mohd", "md"}:
            normalized.append("md")
        elif t in {"most", "mst", "mosa"}:
            normalized.append("mst")
        elif t in {"dr", "prof", "professor", "engr", "eng", "mr", "ms", "mrs", "phd", "ph", "assoc", "asst", "frsc"}:
            continue
        elif t == "d" and normalized:
            continue
        else:
            normalized.append(t)
    full_joined = " ".join(normalized)
    core = [t for t in normalized if t not in {"md", "mst"} and len(t) >= 2]
    # fallback if core is empty
    if not core:
        core = [t for t in normalized if len(t) >= 2]
    return " ".join(core), core, full_joined


def fetch_just_openalex_authors() -> list[dict]:
    """Paginate through all authors affiliated with JUST on OpenAlex using page=1..N."""
    authors: list[dict] = []
    seen: set[str] = set()
    select = "id,orcid,display_name,display_name_alternatives,works_count,cited_by_count,summary_stats,last_known_institutions,topics"
    for page in range(1, 20):
        params = {
            "filter": f"affiliations.institution.id:{JUST_OA_ID}",
            "per-page": 200,
            "page": page,
            "sort": "cited_by_count:desc",
            "select": select,
        }
        r = None
        for attempt in range(3):
            try:
                resp = requests.get("https://api.openalex.org/authors", params=params, headers=OA_HEADERS, timeout=30)
                if resp.status_code == 429:
                    time.sleep(1.5 * (attempt + 1))
                    continue
                if resp.status_code == 401:
                    print(f"  [INFO] page {page} hit 401; stopping pagination cleanly.")
                    return authors
                resp.raise_for_status()
                r = resp.json()
                break
            except Exception as e:
                print(f"  [WARN] page {page} attempt {attempt+1}: {e}")
                time.sleep(1.0)
        if not r:
            break
        batch = r.get("results", [])
        if not batch:
            break
        for a in batch:
            aid = a.get("id", "")
            if aid and aid not in seen:
                seen.add(aid)
                authors.append(a)
        if page % 5 == 0 or len(batch) < 200:
            print(f"  Fetched {len(authors)} OpenAlex JUST authors (page {page})")
        if len(batch) < 200:
            break
    return authors


def score_candidate(fac: dict, oa: dict, pub_blob: str) -> tuple[float, str]:
    """Return (confidence_score, match_kind) for pairing a JUST faculty member with an OpenAlex author."""
    f_core_str, f_core, f_full = strip_titles_and_normalize(fac["name"])
    if not f_core:
        return 0.0, "none"

    names = [oa.get("display_name") or ""] + (oa.get("display_name_alternatives") or [])[:12]
    best_name_score = 0.0
    match_kind = "none"

    f_core_set = set(f_core)
    f_last = f_core[-1]
    f_first = f_core[0]

    for nm in names:
        a_core_str, a_core, a_full = strip_titles_and_normalize(nm)
        if not a_core:
            continue
        a_core_set = set(a_core)
        a_last = a_core[-1]
        a_first = a_core[0]

        # 1) Exact core string match
        if f_core_str == a_core_str and len(f_core) >= 2:
            s = 100.0 if nm == oa.get("display_name") else 92.0
            if s > best_name_score:
                best_name_score = s
                match_kind = "exact"
        # 2) Same token set (reordered e.g. "Last First Middle")
        elif f_core_set == a_core_set and len(f_core_set) >= 2:
            s = 94.0 if nm == oa.get("display_name") else 86.0
            if s > best_name_score:
                best_name_score = s
                match_kind = "exact"
        # 3) Subset match where >=2 meaningful tokens match AND surnames match (e.g. missing middle name)
        elif (
            len(f_core) >= 2
            and len(a_core) >= 2
            and f_last == a_last
            and (f_core_set.issubset(a_core_set) or a_core_set.issubset(f_core_set))
            and len(f_core_set & a_core_set) >= 2
        ):
            s = 76.0 if nm == oa.get("display_name") else 68.0
            # Penalize very generic 2-word subset collision if first name disagrees completely
            if f_first != a_first and not (len(f_first) == 1 or len(a_first) == 1):
                s -= 18.0
            if s > best_name_score:
                best_name_score = s
                match_kind = "high"
        # 4) Initial + exact middle/last (e.g., "S. M. Galib" -> "Syed Md. Galib" or "M. A. Islam" -> "Md. Aminul Islam")
        elif (
            len(f_core) >= 2
            and len(a_core) >= 2
            and f_last == a_last
            and len(f_core_set & a_core_set) == 1
            and len(f_last) >= 4
            and (f_first[0] == a_first[0])
            and (len(a_first) == 1 or len(f_first) == 1 or f_first[:4] == a_first[:4])
            and not (f_first[:3] != a_first[:3] and len(f_first) >= 4 and len(a_first) >= 4)
        ):
            # Only weak match — requires strong topic overlap + JUST current affiliation!
            s = 46.0
            if s > best_name_score:
                best_name_score = s
                match_kind = "topic"

    if best_name_score < 45:
        return 0.0, "none"

    # Last-known JUST affiliation bonus
    lkis = [i.get("id", "") for i in (oa.get("last_known_institutions") or [])]
    is_current_just = any(JUST_OA_ID in iid for iid in lkis)
    aff_bonus = 10.0 if is_current_just else 0.0

    # Topic / department / published title overlap
    oa_topics = " ".join(
        f"{t.get('display_name', '')} {(t.get('field') or {}).get('display_name', '')} {(t.get('subfield') or {}).get('display_name', '')}"
        for t in (oa.get("topics") or [])[:12]
    ).lower()
    dept_hints = DEPT_TOPIC_HINTS.get(fac["deptAbbr"].upper(), set())
    fac_blob = (pub_blob + " " + " ".join(fac.get("researchInterests", [])) + " " + fac.get("deptName", "") + " " + fac.get("qualification", "")).lower()

    topic_hits = 0
    for hint in dept_hints:
        if hint in oa_topics:
            topic_hits += 1
    # Also check words from faculty's actual JUST publication titles / interests
    interest_tokens = {
        tok for tok in re.split(r"[^a-z]+", fac_blob)
        if len(tok) >= 5 and tok not in {"study", "based", "using", "analysis", "effect", "review", "system", "model", "bangladesh", "jashore", "science", "technology", "department", "university", "engineering"}
    }
    direct_overlap = sum(1 for tok in interest_tokens if tok in oa_topics)
    topic_bonus = min(22.0, topic_hits * 3.5 + direct_overlap * 2.5)

    total = best_name_score + aff_bonus + topic_bonus
    # For weak/initial matches require genuine topic overlap + current JUST affiliation
    if match_kind == "topic" and not (is_current_just and (topic_hits >= 2 or direct_overlap >= 2)):
        return 0.0, "none"
    # For subset matches avoid false positive when topics completely disagree
    if match_kind == "high" and not is_current_just and topic_bonus < 3.5:
        return 0.0, "none"

    return total, match_kind


def remove_bangla_from_data() -> None:
    print("\nCleaning all Bengali-script text from public/data/*.json...")

    # 1) overview.json
    ov_path = DATA_DIR / "overview.json"
    ov = json.loads(ov_path.read_text(encoding="utf-8"))
    ov["university"].pop("bengaliName", None)
    ov["odommo71"].pop("bengaliName", None)
    clean_ticker = []
    for t in ov.get("ticker", []):
        title = t.get("title", "")
        if BN_RE.search(title):
            if "২০২৬" in title or "ক্যালেন্ডার" in title:
                clean_ticker.append({"title": "JUST Academic Calendar 2026 (Official PDF)", "link": t.get("link", "")})
            # drop other untranslated Bangla ticker lines
        else:
            clean_ticker.append(t)
    ov["ticker"] = clean_ticker
    ov_path.write_text(json.dumps(ov, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # 2) campus.json
    cp_path = DATA_DIR / "campus.json"
    cp = json.loads(cp_path.read_text(encoding="utf-8"))
    for h in cp.get("halls", []):
        if BN_RE.search(h.get("messageTitle", "")) or BN_RE.search(h.get("description", "")):
            h["messageTitle"] = "About " + h["name"]
            h["description"] = (
                "Shaheed Mashiur Rahman Hall is one of the modern residential halls at Jashore University of Science and Technology. "
                "Named after Shaheed Mashiur Rahman — renowned lawyer, former Law Minister, and martyred parliamentarian of the 1971 Liberation War from Jashore — "
                "the hall provides residential accommodation, dining, study facilities, and student community activities."
            )
    cp["notices"] = [n for n in cp.get("notices", []) if not BN_RE.search(n.get("title", ""))]
    cp["news"] = [n for n in cp.get("news", []) if not BN_RE.search(n.get("title", "")) and not BN_RE.search(n.get("summary", ""))]
    cp["events"] = [e for e in cp.get("events", []) if not BN_RE.search(e.get("title", "")) and not BN_RE.search(e.get("summary", ""))]
    cp["downloads"] = [d for d in cp.get("downloads", []) if not BN_RE.search(d.get("title", ""))]
    cp["seminars"] = [s for s in cp.get("seminars", []) if not BN_RE.search(s.get("title", ""))]
    cp["workshops"] = [w for w in cp.get("workshops", []) if not BN_RE.search(w.get("title", ""))]
    cp_path.write_text(json.dumps(cp, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Sync updated English counts inside overview.json
    ov["liveCounts"]["notices"] = len(cp["notices"])
    ov["liveCounts"]["events"] = len(cp["events"])
    ov["liveCounts"]["seminars"] = len(cp["seminars"])
    ov["liveCounts"]["workshops"] = len(cp["workshops"])
    ov_path.write_text(json.dumps(ov, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # 3) Strip stray Bangla snippets inside faculty.json, projects.json, publications*.json, gaps.json
    def scrub_str(s: str) -> str:
        if not s or not BN_RE.search(s):
            return s
        cleaned = BN_RE.sub("", s)
        cleaned = re.sub(r"\(\s*[,;:/-]*\s*\)", "", cleaned)
        cleaned = re.sub(r"\s{2,}", " ", cleaned).strip(" ,;:-")
        return cleaned

    fac_path = DATA_DIR / "faculty.json"
    fac = json.loads(fac_path.read_text(encoding="utf-8"))
    for f in fac:
        for k in ("name", "bio", "qualification", "office"):
            if k in f and isinstance(f[k], str):
                f[k] = scrub_str(f[k])
        f["researchInterests"] = [scrub_str(ri) for ri in f.get("researchInterests", []) if scrub_str(ri)]
    fac_path.write_text(json.dumps(fac, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    for pname in ("publications.json", "publications-recent.json"):
        pp = DATA_DIR / pname
        pubs = json.loads(pp.read_text(encoding="utf-8"))
        pubs = [p for p in pubs if not BN_RE.search(p.get("title", ""))]
        for p in pubs:
            for k in ("venue", "authors", "citation"):
                if isinstance(p.get(k), str):
                    p[k] = scrub_str(p[k])
        pp.write_text(json.dumps(pubs, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    pr_path = DATA_DIR / "projects.json"
    pr = json.loads(pr_path.read_text(encoding="utf-8"))
    for key in ("officialProjects", "academicProjects", "theses", "researches", "labs", "clubs", "industry"):
        items = pr.get(key, [])
        cleaned_items = []
        for it in items:
            if BN_RE.search(it.get("title", "") or it.get("name", "")):
                continue
            for fk in ("description", "location"):
                if isinstance(it.get(fk), str):
                    it[fk] = scrub_str(it[fk])
            cleaned_items.append(it)
        pr[key] = cleaned_items
    pr_path.write_text(json.dumps(pr, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Assert zero Bangla across ALL public/data/*.json!
    for jp in sorted(DATA_DIR.glob("*.json")):
        txt = jp.read_text(encoding="utf-8")
        hits = BN_RE.findall(txt)
        assert not hits, f"Bangla still found in {jp.name}: {hits[:5]}"
    print("  [PASS] Zero Bengali-script characters remain in public/data/*.json!")


def main() -> None:
    print("1) Fetching all OpenAlex authors affiliated with JUST...")
    oa_authors = fetch_just_openalex_authors()
    print(f"  Total OpenAlex authors fetched: {len(oa_authors)}")

    fac_path = DATA_DIR / "faculty.json"
    faculty = json.loads(fac_path.read_text(encoding="utf-8"))
    pubs = json.loads((DATA_DIR / "publications.json").read_text(encoding="utf-8"))

    # Group publication titles by teacherId for accurate disambiguation
    pub_titles_by_tid: dict[str, list[str]] = defaultdict(list)
    for p in pubs:
        tid = p.get("teacherId")
        if tid:
            pub_titles_by_tid[tid].append(p.get("title", ""))

    # Build surname index over OpenAlex authors for fast accurate scoring
    oa_by_token: dict[str, list[dict]] = defaultdict(list)
    for a in oa_authors:
        seen_toks = set()
        for nm in [a.get("display_name") or ""] + (a.get("display_name_alternatives") or [])[:12]:
            _, core, _ = strip_titles_and_normalize(nm)
            if core:
                last = core[-1]
                if last not in seen_toks:
                    seen_toks.add(last)
                    oa_by_token[last].append(a)
                if core[0] not in seen_toks and len(core[0]) >= 4:
                    seen_toks.add(core[0])
                    oa_by_token[core[0]].append(a)

    print("2) Matching 378 JUST faculty members against OpenAlex authors...")
    pair_candidates: list[tuple[float, str, int, dict]] = []
    for idx, f in enumerate(faculty):
        _, f_core, _ = strip_titles_and_normalize(f["name"])
        if not f_core:
            continue
        # gather candidate OpenAlex authors sharing surname or core token
        pool_map = {}
        for tok in f_core:
            if len(tok) >= 3:
                for a in oa_by_token.get(tok, []):
                    pool_map[a["id"]] = a
        pub_blob = " ".join(pub_titles_by_tid.get(f["id"], [])[:25])
        best_for_fac = []
        for a in pool_map.values():
            sc, kind = score_candidate(f, a, pub_blob)
            if sc >= 70.0:
                best_for_fac.append((sc, kind, idx, a))
        best_for_fac.sort(key=lambda x: (x[0], x[3].get("works_count", 0)), reverse=True)
        pair_candidates.extend(best_for_fac[:3])

    # Greedy highest-confidence unique 1-to-1 assignment
    pair_candidates.sort(key=lambda x: (x[0], x[3].get("cited_by_count", 0)), reverse=True)
    assigned_fac: set[int] = set()
    assigned_oa: set[str] = set()
    match_stats = {"exact": 0, "high": 0, "topic": 0, "unmatched": 0}

    for f in faculty:
        f["citations"] = None
        f["hIndex"] = None
        f["i10Index"] = None
        f["oaWorksCount"] = None
        f["openAlexId"] = ""
        f["orcid"] = ""
        f["citationMatch"] = "none"

    for sc, kind, idx, a in pair_candidates:
        oid = a.get("id", "")
        if idx in assigned_fac or oid in assigned_oa:
            continue
        assigned_fac.add(idx)
        assigned_oa.add(oid)
        ss = a.get("summary_stats") or {}
        f = faculty[idx]
        f["citations"] = int(a.get("cited_by_count") or 0)
        f["hIndex"] = int(ss.get("h_index") or 0)
        f["i10Index"] = int(ss.get("i10_index") or 0)
        f["oaWorksCount"] = int(a.get("works_count") or 0)
        f["openAlexId"] = oid.split("/")[-1]
        f["orcid"] = a.get("orcid") or ""
        f["citationMatch"] = kind
        match_stats[kind] += 1

    match_stats["unmatched"] = len(faculty) - len(assigned_fac)
    print("  Match summary:", match_stats)

    # Secondary lookup for unmatched faculty with >= 5 JUST journals (try direct OpenAlex search restricted to JUST!)
    unmatched_active = [f for f in faculty if f["citations"] is None and f.get("journalCount", 0) >= 5]
    print(f"  Checking {len(unmatched_active)} unmatched active faculty via targeted OpenAlex query...")
    recovered = 0
    for f in unmatched_active[:60]:
        clean_q = re.sub(r"\([^)]*\)|\b(Dr|Prof|Professor|Engr|PhD|Ph\.D\.?)\b\.?", "", f["name"], flags=re.I).strip(" ,.")
        if len(clean_q) < 4:
            continue
        try:
            r = requests.get(
                "https://api.openalex.org/authors",
                params={"search": clean_q, "filter": f"affiliations.institution.id:{JUST_OA_ID}", "per-page": 3},
                headers=OA_HEADERS,
                timeout=15,
            )
            if r.status_code != 200:
                continue
            results = r.json().get("results", [])
            pub_blob = " ".join(pub_titles_by_tid.get(f["id"], [])[:25])
            best = None
            for a in results:
                oid = a.get("id", "")
                if oid in assigned_oa:
                    continue
                sc, kind = score_candidate(f, a, pub_blob)
                if sc >= 65.0 and (not best or sc > best[0]):
                    best = (sc, kind, a)
            if best:
                _, kind, a = best
                oid = a.get("id", "")
                assigned_oa.add(oid)
                ss = a.get("summary_stats") or {}
                f["citations"] = int(a.get("cited_by_count") or 0)
                f["hIndex"] = int(ss.get("h_index") or 0)
                f["i10Index"] = int(ss.get("i10_index") or 0)
                f["oaWorksCount"] = int(a.get("works_count") or 0)
                f["openAlexId"] = oid.split("/")[-1]
                f["orcid"] = a.get("orcid") or ""
                f["citationMatch"] = kind
                recovered += 1
        except Exception:
            pass
    print(f"  Recovered {recovered} more faculty matches.")

    fac_path.write_text(json.dumps(faculty, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Show top 12 matched faculty for sanity check
    matched = [f for f in faculty if f["citations"] is not None]
    matched.sort(key=lambda x: x["citations"], reverse=True)
    print(f"\n  TOTAL MATCHED: {len(matched)}/{len(faculty)} faculty members ({100*len(matched)/len(faculty):.1f}%)")
    print("  Top 12 by OpenAlex citations:")
    for f in matched[:12]:
        print(f"    {f['name']:<32} | {f['deptAbbr']:<5} | cit={f['citations']:>6} | h={f['hIndex']:>3} | i10={f['i10Index']:>3} | oaW={f['oaWorksCount']:>3} | {f['citationMatch']}")

    # Sync citations summary into overview.json
    ov_path = DATA_DIR / "overview.json"
    ov = json.loads(ov_path.read_text(encoding="utf-8"))
    ov["liveCounts"]["facultyWithCitations"] = len(matched)
    ov_path.write_text(json.dumps(ov, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # 3) Remove all Bangla text from all data JSON files
    remove_bangla_from_data()
    print("\nALL ENRICHMENT & ENGLISH CLEANUP COMPLETE!")


if __name__ == "__main__":
    main()
