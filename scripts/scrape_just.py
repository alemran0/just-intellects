#!/usr/bin/env python3
"""
Scrape public institutional and research data for Jashore University of Science
and Technology (JUST) from its official public API (api.v2.just.edu.bd) and
OpenAlex (I923003605), then write clean, sanitized JSON files to public/data/.

Privacy: strips personal fields (fingerprints, signatures, private home
addresses) from faculty profiles and only retains public academic directory data.
"""

from __future__ import annotations

import html
import json
import os
import re
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)

JUST_API = "https://api.v2.just.edu.bd/api"
JUST_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; JUSTResearchBrain/1.0)",
    "Origin": "https://just.edu.bd",
    "Referer": "https://just.edu.bd/",
}
DEPT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; JUSTResearchBrain/1.0)",
    "Origin": "https://cse.just.edu.bd",
    "Referer": "https://cse.just.edu.bd/",
}
OPENALEX_API = "https://api.openalex.org"
OA_HEADERS = {
    "User-Agent": "JUSTResearchBrain/1.0 (https://just.edu.bd; mailto:research@just-portal.local)"
}
JUST_OA_ID = "I923003605"

SESSION = requests.Session()


def get_json(url: str, params: dict | None = None, headers: dict | None = None, retries: int = 3, timeout: int = 25) -> Any:
    for attempt in range(retries):
        try:
            r = SESSION.get(url, params=params, headers=headers or JUST_HEADERS, timeout=timeout)
            if r.status_code == 404:
                return None
            if r.status_code == 429:
                time.sleep(1.5 * (attempt + 1))
                continue
            r.raise_for_status()
            return r.json()
        except Exception as e:
            if attempt == retries - 1:
                print(f"  [WARN] Failed {url} {params}: {e}")
                return None
            time.sleep(0.8 * (attempt + 1))
    return None


def fetch_all_paginated(endpoint: str, limit: int = 200, max_items: int | None = None, extra_params: dict | None = None, headers: dict | None = None) -> list[dict]:
    items: list[dict] = []
    skip = 0
    total = None
    while True:
        params = {"limit": limit, "skip": skip}
        if extra_params:
            params.update(extra_params)
        data = get_json(f"{JUST_API}{endpoint}", params=params, headers=headers)
        if not isinstance(data, dict):
            break
        batch = data.get("response", [])
        if total is None:
            try:
                total = int(data.get("count") or 0)
            except (TypeError, ValueError):
                total = 0
        if not isinstance(batch, list) or not batch:
            break
        items.extend(batch)
        skip += len(batch)
        if max_items and len(items) >= max_items:
            items = items[:max_items]
            break
        if total and skip >= total:
            break
        if len(batch) < limit:
            break
    return items


def strip_html(raw: str | None) -> str:
    if not raw or not isinstance(raw, str):
        return ""
    if raw.strip().lower() in {"none", "null", "n/a", "undefined"}:
        return ""
    soup = BeautifulSoup(raw, "lxml")
    for br in soup.find_all(["br", "p", "li", "h1", "h2", "h3", "h4"]):
        br.append(" ")
    text = html.unescape(soup.get_text(" ", strip=True))
    text = re.sub(r"\s+", " ", text).strip()
    return text


def clean_url(u: str | None) -> str:
    if not u or not isinstance(u, str):
        return ""
    u = u.strip()
    if u.lower() in {"none", "null", "n/a", "#", "undefined", ""}:
        return ""
    if u.startswith("http://") or u.startswith("https://"):
        return u
    if u.startswith("www.") or re.match(r"^[a-z0-9-]+\.[a-z]{2,}", u, re.I):
        return "https://" + u
    return ""


def clean_str(v: Any) -> str:
    if v is None:
        return ""
    s = str(v).strip()
    if s.lower() in {"none", "null", "undefined"}:
        return ""
    return re.sub(r"\s+", " ", s)


def extract_doi(text: str) -> str:
    if not text:
        return ""
    m = re.search(r"(10\.\d{4,9}/[-._;()/:A-Z0-9]+)", text, re.I)
    return m.group(1).rstrip(".,;)]>") if m else ""


def extract_first_href(raw_html: str) -> str:
    if not raw_html or "<a" not in raw_html.lower():
        return ""
    m = re.search(r'href=["\']([^"\']+)["\']', raw_html, re.I)
    return clean_url(m.group(1)) if m else ""


def extract_year(value: Any, fallback_date: str | None = None) -> int | None:
    if value is not None:
        m = re.search(r"(19\d{2}|20[0-2]\d)", str(value))
        if m:
            y = int(m.group(1))
            if 1990 <= y <= 2028:
                return y
    if fallback_date:
        m = re.search(r"(19\d{2}|20[0-2]\d)", str(fallback_date))
        if m:
            y = int(m.group(1))
            if 1990 <= y <= 2028:
                return y
    return None


def parse_journal_or_conf_raw(raw_html: str) -> dict[str, str]:
    """Extract clean citation text, link, DOI, and best-effort title from raw HTML."""
    href = extract_first_href(raw_html)
    plain = strip_html(raw_html)
    doi = extract_doi(href or plain)
    title = ""
    # Look for quoted title (curly or straight quotes)
    m = re.search(r'[“"]([^“"]{12,280})[”"]', plain)
    if m:
        title = m.group(1).strip().rstrip(",.")
    if not title:
        # Take longest segment split by periods if reasonable
        parts = [p.strip() for p in re.split(r"\.\s+", plain) if len(p.strip()) > 15]
        if len(parts) >= 2:
            title = parts[1][:260]
        elif parts:
            title = parts[0][:260]
    # Try bold venue
    venue = ""
    if raw_html and "<strong" in raw_html.lower():
        soup = BeautifulSoup(raw_html, "lxml")
        strongs = [s.get_text(" ", strip=True) for s in soup.find_all("strong")]
        # Often venue is the last strong tag longer than 3 chars
        for s in reversed(strongs):
            if 3 < len(s) < 120 and not re.search(r"\b(md|dr|prof|khan|hossain|rahman|islam|ahmed|alam|uddin|sarker|roy|das)\b", s, re.I):
                venue = s
                break
    return {
        "title": title or plain[:200],
        "citation": plain[:500],
        "venue": venue[:120],
        "link": href or (f"https://doi.org/{doi}" if doi else ""),
        "doi": doi,
    }


def normalize_unicode_bold(text: str) -> str:
    """Convert mathematical bold/sans-serif unicode letters sometimes pasted into JUST lab names."""
    out = []
    for ch in text:
        cp = ord(ch)
        if 0x1D400 <= cp <= 0x1D419:
            out.append(chr(ord("A") + cp - 0x1D400))
        elif 0x1D41A <= cp <= 0x1D433:
            out.append(chr(ord("a") + cp - 0x1D41A))
        elif 0x1D5D4 <= cp <= 0x1D5ED:
            out.append(chr(ord("A") + cp - 0x1D5D4))
        elif 0x1D5EE <= cp <= 0x1D607:
            out.append(chr(ord("a") + cp - 0x1D5EE))
        elif 0x1D7CE <= cp <= 0x1D7D7:
            out.append(chr(ord("0") + cp - 0x1D7CE))
        elif 0x1D7EC <= cp <= 0x1D7F5:
            out.append(chr(ord("0") + cp - 0x1D7EC))
        else:
            out.append(ch)
    return "".join(out)


def reconstruct_abstract(inverted_index: dict | None) -> str:
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    pos_map: dict[int, str] = {}
    for word, positions in inverted_index.items():
        for pos in positions:
            pos_map[pos] = word
    if not pos_map:
        return ""
    words = [pos_map.get(i, "") for i in range(max(pos_map.keys()) + 1)]
    text = " ".join(w for w in words if w)
    return text[:900] + ("…" if len(text) > 900 else "")


def safe_date(val: str | None) -> str:
    if not val or not isinstance(val, str):
        return ""
    # Fix weird "+012026-02-03" dates seen in JUST notices
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", val)
    if m:
        return f"{m.group(1)}-{m.group(2)}-{m.group(3)}"
    return ""


def write_json(name: str, data: Any) -> int:
    path = OUT_DIR / name
    txt = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    path.write_text(txt, encoding="utf-8")
    size_kb = path.stat().st_size / 1024
    print(f"  -> Wrote {name} ({size_kb:.1f} KB)")
    return int(path.stat().st_size)


def main() -> None:
    print("1) Fetching core university structure...")
    info_raw = (get_json(f"{JUST_API}/information") or {}).get("response", [])
    stats = [{"name": clean_str(i.get("name")), "value": clean_str(i.get("value")), "order": i.get("order", 0)} for i in info_raw]
    stats.sort(key=lambda x: x["order"])

    vision_page = get_json(f"{JUST_API}/pages/VISION-and-MISSION-of-JUST") or {}
    vision_html = vision_page.get("content", "")
    vision_text = strip_html(vision_html)

    faculties_list = (get_json(f"{JUST_API}/faculties") or {}).get("response", [])
    departments_list = (get_json(f"{JUST_API}/departments") or {}).get("response", [])

    # Fetch rich faculty details (about, message, dean_image, contact)
    faculties = []
    fac_by_id = {}
    for f in faculties_list:
        abbr = clean_str(f.get("abbr"))
        detail = get_json(f"{JUST_API}/faculties/{abbr}") if abbr else None
        d = detail if isinstance(detail, dict) else f
        fac_obj = {
            "id": d.get("_id"),
            "name": clean_str(d.get("name")),
            "abbr": abbr.lower(),
            "dean": clean_str(d.get("dean")),
            "deanImage": clean_url(d.get("dean_image")),
            "about": strip_html(d.get("about")),
            "message": strip_html(d.get("message"))[:1600],
            "contact": strip_html(d.get("contact")),
            "order": d.get("order", 0),
        }
        faculties.append(fac_obj)
        fac_by_id[fac_obj["id"]] = fac_obj
    faculties.sort(key=lambda x: x["order"])
    print(f"  Faculties: {len(faculties)}")

    # Build departments map
    departments = []
    dept_by_id = {}
    for d in departments_list:
        fac_ref = d.get("faculty") or {}
        fid = fac_ref.get("_id") if isinstance(fac_ref, dict) else fac_ref
        fac_obj = fac_by_id.get(fid, {})
        abbr = clean_str(d.get("abbr"))
        dept_obj = {
            "id": d.get("_id"),
            "name": clean_str(d.get("name")),
            "abbr": abbr,
            "slug": abbr.lower(),
            "facultyId": fid,
            "facultyName": fac_obj.get("name") or clean_str(fac_ref.get("name") if isinstance(fac_ref, dict) else ""),
            "facultyAbbr": fac_obj.get("abbr", ""),
            "order": d.get("order", 0),
            "website": f"https://{abbr.lower()}.just.edu.bd/" if abbr else "https://just.edu.bd/departments",
            "facultyCount": 0,
            "journalCount": 0,
            "conferenceCount": 0,
            "bookCount": 0,
            "projectCount": 0,
            "thesisCount": 0,
            "labCount": 0,
        }
        departments.append(dept_obj)
        dept_by_id[dept_obj["id"]] = dept_obj
    departments.sort(key=lambda x: (x["facultyName"], x["order"], x["name"]))
    print(f"  Departments: {len(departments)}")

    print("2) Fetching faculty members from every department...")
    teacher_stubs: list[tuple[dict, dict]] = []
    seen_teacher_ids = set()
    for dept in departments:
        tlist = get_json(f"{JUST_API}/teachers/list", params={"department": dept["id"]}, headers=DEPT_HEADERS)
        if isinstance(tlist, list):
            for t in tlist:
                tid = t.get("_id")
                if tid and tid not in seen_teacher_ids:
                    seen_teacher_ids.add(tid)
                    teacher_stubs.append((dept, t))
    print(f"  Found {len(teacher_stubs)} unique faculty stubs across {len(departments)} departments.")

    def fetch_profile(item: tuple[dict, dict]) -> dict:
        dept, stub = item
        username = clean_str(stub.get("username"))
        profile = get_json(f"{JUST_API}/teachers/profile/{username}", headers=DEPT_HEADERS) if username else None
        p = profile if isinstance(profile, dict) else {}

        contact = p.get("contact") if isinstance(p.get("contact"), dict) else {}
        imp = p.get("important_links") if isinstance(p.get("important_links"), dict) else {}
        soc = p.get("social") if isinstance(p.get("social"), dict) else {}

        # Extract research interests cleanly (can be list of dicts or strings)
        ri_raw = p.get("research_interests") or []
        interests: list[str] = []
        if isinstance(ri_raw, list):
            for ri in ri_raw:
                if isinstance(ri, dict):
                    val = clean_str(ri.get("name") or ri.get("title") or ri.get("topic") or strip_html(ri.get("description", "")))
                else:
                    val = strip_html(str(ri))
                if val and len(val) < 120 and val.lower() not in {x.lower() for x in interests}:
                    interests.append(val)
        interests = interests[:12]

        # Extract education list (degree, institute, year)
        edus_raw = p.get("educations") or []
        educations = []
        if isinstance(edus_raw, list):
            for e in edus_raw[:8]:
                if isinstance(e, dict):
                    educations.append({
                        "degree": clean_str(e.get("degree") or e.get("title") or e.get("exam")),
                        "subject": clean_str(e.get("subject") or e.get("field") or e.get("department") or e.get("group")),
                        "institution": clean_str(e.get("institute") or e.get("institution") or e.get("university")),
                        "year": clean_str(e.get("passing_year") or e.get("year") or e.get("duration")),
                    })

        # Extract job/academic appointments safely
        jobs_raw = p.get("job_informaitons") or []
        appointments = []
        if isinstance(jobs_raw, list):
            for j in jobs_raw[:10]:
                if isinstance(j, dict):
                    desig = clean_str(j.get("designation") or j.get("title") or j.get("position"))
                    org = clean_str(j.get("organization") or j.get("institute") or j.get("office") or j.get("department"))
                    if desig or org:
                        appointments.append({
                            "designation": desig,
                            "organization": org,
                            "period": clean_str(j.get("duration") or j.get("period") or j.get("joining_date")),
                        })

        email = clean_str(contact.get("email") or p.get("email"))
        if email and "@" not in email:
            email = ""

        # Explicitly construct clean public academic profile (no fingerprints/signature/home address!)
        return {
            "id": p.get("_id") or stub.get("_id"),
            "username": username or stub.get("_id"),
            "name": clean_str(p.get("name") or stub.get("name")),
            "designation": clean_str(p.get("designation") or stub.get("designation")),
            "departmentId": dept["id"],
            "deptName": dept["name"],
            "deptAbbr": dept["abbr"],
            "deptSlug": dept["slug"],
            "facultyId": dept["facultyId"],
            "facultyName": dept["facultyName"],
            "facultyAbbr": dept["facultyAbbr"],
            "qualification": clean_str(p.get("qualification") or stub.get("qualification"))[:420],
            "bio": strip_html(p.get("bio"))[:1200],
            "image": clean_url(p.get("profileimg") or stub.get("profileimg")),
            "studyLeave": bool(p.get("study_leave")),
            "researchInterests": interests,
            "educations": educations,
            "appointments": appointments,
            "email": email,
            "phone": clean_str(contact.get("phone"))[:40],
            "office": strip_html(contact.get("office_address"))[:160],
            "links": {
                "scholar": clean_url(imp.get("scholar")),
                "researchGate": clean_url(imp.get("research_gate")),
                "website": clean_url(imp.get("webaddress")),
                "linkedin": clean_url(soc.get("linkedin")),
                "twitter": clean_url(soc.get("twitter")),
            },
            "order": p.get("order", 99),
            "journalCount": 0,
            "conferenceCount": 0,
            "bookCount": 0,
            "patentCount": 0,
            "projectCount": 0,
            "researchCount": 0,
        }

    faculty_records: list[dict] = []
    with ThreadPoolExecutor(max_workers=10) as ex:
        futs = [ex.submit(fetch_profile, item) for item in teacher_stubs]
        done = 0
        for fut in as_completed(futs):
            faculty_records.append(fut.result())
            done += 1
            if done % 100 == 0 or done == len(futs):
                print(f"    Fetched {done}/{len(futs)} profiles")

    faculty_by_id = {f["id"]: f for f in faculty_records}
    faculty_records.sort(key=lambda x: (x["deptName"], x["order"] if isinstance(x["order"], int) else 99, x["name"]))

    print("3) Fetching publications (journals, conferences, books, patents, researches)...")
    raw_journals = fetch_all_paginated("/journals", limit=250)
    raw_confs = fetch_all_paginated("/conferences", limit=250)
    raw_books = fetch_all_paginated("/books", limit=200)
    raw_patents = fetch_all_paginated("/patents", limit=50)
    raw_researches = fetch_all_paginated("/researches", limit=200)
    print(f"  Journals: {len(raw_journals)}, Confs: {len(raw_confs)}, Books: {len(raw_books)}, Patents: {len(raw_patents)}, Researches: {len(raw_researches)}")

    publications: list[dict] = []
    pub_year_counts: Counter = Counter()

    for j in raw_journals:
        ref = j.get("ref")
        fac = faculty_by_id.get(ref) if isinstance(ref, str) else None
        did = j.get("department") or (fac["departmentId"] if fac else None)
        dept = dept_by_id.get(did) if isinstance(did, str) else None
        raw_txt = j.get("raw") or ""
        parsed = parse_journal_or_conf_raw(raw_txt)
        title = clean_str(j.get("title")) or parsed["title"]
        if not title:
            continue
        year = extract_year(j.get("year"), j.get("published_on") or j.get("createdAt"))
        if year and 2005 <= year <= 2027:
            pub_year_counts[year] += 1
        venue = clean_str((j.get("publication") or {}).get("name")) if isinstance(j.get("publication"), dict) else ""
        if not venue:
            venue = parsed["venue"]
        doi = extract_doi(parsed["doi"] or parsed["link"] or title)
        link = clean_url(parsed["link"]) or (f"https://doi.org/{doi}" if doi else "")
        authors_raw = j.get("authors") or []
        authors = ", ".join(strip_html(a.get("name") if isinstance(a, dict) else str(a)) for a in authors_raw if a)[:220]
        if fac:
            fac["journalCount"] += 1
        if dept:
            dept["journalCount"] += 1
        publications.append({
            "id": j.get("_id"),
            "type": "journal",
            "title": title[:260],
            "venue": venue[:120],
            "year": year,
            "doi": doi,
            "link": link,
            "authors": authors or (fac["name"] if fac else ""),
            "teacherId": fac["id"] if fac else "",
            "teacherUsername": fac["username"] if fac else "",
            "teacherName": fac["name"] if fac else "",
            "deptId": dept["id"] if dept else "",
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
            "facultyAbbr": dept["facultyAbbr"] if dept else "",
            "citation": (parsed["citation"] if raw_txt else "")[:380],
        })

    for c in raw_confs:
        ref = c.get("ref")
        fac = faculty_by_id.get(ref) if isinstance(ref, str) else None
        did = c.get("department") or (fac["departmentId"] if fac else None)
        dept = dept_by_id.get(did) if isinstance(did, str) else None
        raw_txt = c.get("raw") or ""
        parsed = parse_journal_or_conf_raw(raw_txt)
        title = clean_str(c.get("title")) or parsed["title"]
        if not title:
            continue
        year = extract_year(c.get("year"), c.get("published_on") or c.get("createdAt"))
        venue = clean_str(c.get("conference")) or parsed["venue"]
        doi = extract_doi(parsed["doi"] or parsed["link"] or title)
        link = clean_url(parsed["link"]) or (f"https://doi.org/{doi}" if doi else "")
        if fac:
            fac["conferenceCount"] += 1
        if dept:
            dept["conferenceCount"] += 1
        publications.append({
            "id": c.get("_id"),
            "type": "conference",
            "title": title[:260],
            "venue": venue[:120],
            "year": year,
            "doi": doi,
            "link": link,
            "authors": fac["name"] if fac else "",
            "teacherId": fac["id"] if fac else "",
            "teacherUsername": fac["username"] if fac else "",
            "teacherName": fac["name"] if fac else "",
            "deptId": dept["id"] if dept else "",
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
            "facultyAbbr": dept["facultyAbbr"] if dept else "",
            "citation": parsed["citation"][:380],
        })

    for b in raw_books:
        ref = b.get("ref")
        fac = faculty_by_id.get(ref) if isinstance(ref, str) else None
        did = b.get("department") or (fac["departmentId"] if fac else None)
        dept = dept_by_id.get(did) if isinstance(did, str) else None
        title = clean_str(b.get("chapter_title") or b.get("title"))
        book_title = clean_str(b.get("title"))
        if not title:
            continue
        year = extract_year(b.get("published_year"), b.get("published_on") or b.get("createdAt"))
        pub_info = b.get("publication") if isinstance(b.get("publication"), dict) else {}
        venue = clean_str(pub_info.get("name")) or (book_title if book_title != title else "")
        doi = extract_doi(clean_str(b.get("doi")))
        link = clean_url(pub_info.get("link")) or (f"https://doi.org/{doi}" if doi else "")
        authors = ", ".join(strip_html(a.get("name") if isinstance(a, dict) else str(a)) for a in (b.get("authors") or []) if a)[:220]
        if fac:
            fac["bookCount"] += 1
        if dept:
            dept["bookCount"] += 1
        publications.append({
            "id": b.get("_id"),
            "type": "book",
            "title": title[:260],
            "venue": venue[:120],
            "year": year,
            "doi": doi,
            "link": link,
            "authors": authors or (fac["name"] if fac else ""),
            "teacherId": fac["id"] if fac else "",
            "teacherUsername": fac["username"] if fac else "",
            "teacherName": fac["name"] if fac else "",
            "deptId": dept["id"] if dept else "",
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
            "facultyAbbr": dept["facultyAbbr"] if dept else "",
            "citation": f"{book_title} ({venue})"[:320],
        })

    for pat in raw_patents:
        ref = pat.get("ref")
        fac = faculty_by_id.get(ref) if isinstance(ref, str) else None
        did = pat.get("department") or (fac["departmentId"] if fac else None)
        dept = dept_by_id.get(did) if isinstance(did, str) else None
        title = clean_str(pat.get("title"))
        if not title:
            continue
        year = extract_year(pat.get("year_of_issue"), pat.get("issued_on") or pat.get("createdAt"))
        if fac:
            fac["patentCount"] += 1
        publications.append({
            "id": pat.get("_id"),
            "type": "patent",
            "title": title[:260],
            "venue": "Patent",
            "year": year,
            "doi": "",
            "link": "",
            "authors": fac["name"] if fac else "",
            "teacherId": fac["id"] if fac else "",
            "teacherUsername": fac["username"] if fac else "",
            "teacherName": fac["name"] if fac else "",
            "deptId": dept["id"] if dept else "",
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
            "facultyAbbr": dept["facultyAbbr"] if dept else "",
            "citation": title,
        })

    # Sort newest first
    publications.sort(key=lambda x: (x["year"] or 0, x["type"] == "journal"), reverse=True)

    # Researches summary
    researches = []
    for r in raw_researches:
        t = clean_str(r.get("title"))
        if not t:
            continue
        researches.append({
            "id": r.get("_id"),
            "title": t[:260],
            "date": safe_date(r.get("date")),
            "coverImage": clean_url(r.get("cover_image")),
        })

    print("4) Fetching projects, theses, labs, clubs, collaborations, hall of fame...")
    raw_official_projects = fetch_all_paginated("/official-projects", limit=200)
    raw_academic_projects = fetch_all_paginated("/academic-projects", limit=200)
    raw_theses = fetch_all_paginated("/academic-thesis", limit=200)
    raw_industry = fetch_all_paginated("/industry-collaboration", limit=50)
    raw_labs = fetch_all_paginated("/lab", limit=150)
    raw_clubs = fetch_all_paginated("/department/club", limit=50, headers=DEPT_HEADERS)
    raw_hof = fetch_all_paginated("/halloffame", limit=50, headers=DEPT_HEADERS)

    # Fetch rich lab descriptions in parallel
    def fetch_lab(lab: dict) -> dict:
        lid = lab.get("_id")
        det = get_json(f"{JUST_API}/lab/{lid}", headers=DEPT_HEADERS) if lid else None
        d = det if isinstance(det, dict) else lab
        ref = d.get("ref")
        dept = dept_by_id.get(ref) if isinstance(ref, str) else None
        if dept:
            dept["labCount"] += 1
        return {
            "id": lid,
            "name": normalize_unicode_bold(clean_str(d.get("name"))),
            "location": clean_str(d.get("location")),
            "description": strip_html(d.get("description"))[:800],
            "coverImage": clean_url(d.get("cover_image")),
            "deptId": dept["id"] if dept else (ref if isinstance(ref, str) else ""),
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
        }

    labs = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        for res in ex.map(fetch_lab, raw_labs):
            if res["name"]:
                labs.append(res)

    official_projects = []
    for p in raw_official_projects:
        ref = p.get("ref")
        fac = faculty_by_id.get(ref) if isinstance(ref, str) else None
        dept = dept_by_id.get(fac["departmentId"]) if fac else None
        if fac:
            fac["projectCount"] += 1
        if dept:
            dept["projectCount"] += 1
        t = clean_str(p.get("title"))
        if not t:
            continue
        official_projects.append({
            "id": p.get("_id"),
            "title": t[:280],
            "startedOn": safe_date(p.get("started_on")),
            "endingOn": safe_date(p.get("estimate_ending")),
            "teacherId": fac["id"] if fac else "",
            "teacherUsername": fac["username"] if fac else "",
            "teacherName": fac["name"] if fac else "",
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
            "kind": "funded",
        })
    official_projects.sort(key=lambda x: x["startedOn"], reverse=True)

    academic_projects = []
    for p in raw_academic_projects:
        t = clean_str(p.get("title"))
        if not t:
            continue
        members = [clean_str(m.get("name")) for m in (p.get("team_members") or []) if isinstance(m, dict) and m.get("name")]
        academic_projects.append({
            "id": p.get("_id"),
            "title": t[:280],
            "date": safe_date(p.get("published_on") or p.get("date") or p.get("createdAt")),
            "program": clean_str(p.get("program")),
            "session": clean_str(p.get("session")),
            "members": members[:8],
            "kind": "academic",
        })

    theses = []
    for th in raw_theses:
        t = clean_str(th.get("title"))
        if not t:
            continue
        members = [clean_str(m.get("name")) for m in (th.get("team_members") or []) if isinstance(m, dict) and m.get("name")]
        ref = th.get("ref")
        fac = faculty_by_id.get(ref) if isinstance(ref, str) else None
        dept = dept_by_id.get(fac["departmentId"]) if fac else None
        if dept:
            dept["thesisCount"] += 1
        theses.append({
            "id": th.get("_id"),
            "title": t[:280],
            "date": safe_date(th.get("published_on") or th.get("createdAt")),
            "program": clean_str(th.get("program")),
            "session": clean_str(th.get("session")),
            "members": members[:8],
            "supervisorName": fac["name"] if fac else "",
            "supervisorUsername": fac["username"] if fac else "",
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
        })
    theses.sort(key=lambda x: x["date"], reverse=True)

    clubs = []
    for c in raw_clubs:
        ref = c.get("ref")
        dept = dept_by_id.get(ref) if isinstance(ref, str) else None
        name = clean_str(c.get("name"))
        if not name or name.lower() in {"test", "asd"}:
            continue
        clubs.append({
            "id": c.get("_id"),
            "name": name,
            "description": strip_html(c.get("description"))[:500],
            "coverImage": clean_url(c.get("cover_image")),
            "deptAbbr": dept["abbr"] if dept else "",
            "deptName": dept["name"] if dept else "",
        })

    industry = []
    for ind in raw_industry:
        industry.append({
            "id": ind.get("_id"),
            "title": clean_str(ind.get("title") or ind.get("organization") or ind.get("name")),
            "description": strip_html(ind.get("description") or ind.get("about") or "")[:600],
            "link": clean_url(ind.get("link") or ind.get("website")),
        })

    hall_of_fame = []
    for h in raw_hof:
        hall_of_fame.append({
            "id": h.get("_id"),
            "name": clean_str(h.get("name") or f"{h.get('firstname', '')} {h.get('lastname', '')}"),
            "image": clean_url(h.get("image")),
            "reason": clean_str(h.get("reason")),
            "achievements": [clean_str(a) for a in (h.get("achievements") or []) if a],
            "description": strip_html(h.get("description"))[:600],
        })

    # Update faculty counts on departments
    for f in faculty_records:
        d = dept_by_id.get(f["departmentId"])
        if d:
            d["facultyCount"] += 1

    print("5) Fetching offices, halls, institutes, research centers, notices, news, events, seminars, workshops, calendar, downloads...")
    def fetch_office_group(params: dict, category: str) -> list[dict]:
        resp = (get_json(f"{JUST_API}/offices", params=params) or {}).get("response", [])
        out = []
        for o in resp:
            abbr = clean_str(o.get("abbr"))
            det = get_json(f"{JUST_API}/offices/{abbr}") if abbr else None
            msg = (det.get("message") if isinstance(det, dict) else {}) or {}
            out.append({
                "id": o.get("_id"),
                "name": clean_str(o.get("name")),
                "abbr": abbr,
                "category": category,
                "url": clean_url(o.get("url")) or (f"https://just.edu.bd/offices/{abbr}" if abbr else ""),
                "messageTitle": clean_str(msg.get("title")),
                "description": strip_html(msg.get("content"))[:1200],
                "order": o.get("order", 99),
            })
        out.sort(key=lambda x: x["order"])
        return out

    institutes = fetch_office_group({"institute": "true"}, "institute")
    halls = fetch_office_group({"provost": "true"}, "hall")
    research_centers = fetch_office_group({"research_lab": "true"}, "research_center")
    admin_offices = fetch_office_group({"provost": "false", "institute": "false", "research_lab": "false"}, "office")

    raw_notices = fetch_all_paginated("/notices", limit=150, max_items=180)
    raw_news = fetch_all_paginated("/news", limit=100, max_items=80)
    raw_events = fetch_all_paginated("/events", limit=100)
    raw_seminars = fetch_all_paginated("/seminars", limit=150)
    raw_workshops = fetch_all_paginated("/workshops", limit=200)
    raw_calendar = (get_json(f"{JUST_API}/calendar") or {}).get("response", [])
    raw_downloads = fetch_all_paginated("/downloads", limit=100)
    raw_ticker = (get_json(f"{JUST_API}/ticker") or {}).get("response", [])

    notices = [
        {
            "id": n.get("_id"),
            "title": clean_str(n.get("notice")),
            "date": safe_date(n.get("show_date") or n.get("createdAt")),
            "tags": [clean_str(t) for t in (n.get("tags") or []) if t],
            "pinned": bool(n.get("pin")),
            "highlight": bool(n.get("highlight")),
            "file": clean_url(n.get("file_src")),
        }
        for n in raw_notices
        if clean_str(n.get("notice"))
    ]

    news = [
        {
            "id": n.get("_id"),
            "title": clean_str(n.get("title")),
            "slug": clean_str(n.get("slug")),
            "date": safe_date(n.get("show_date") or n.get("date") or n.get("createdAt")),
            "summary": strip_html(n.get("content") or n.get("subtitle") or "")[:360],
            "image": clean_url(n.get("cover_image") or (n.get("images")[0] if isinstance(n.get("images"), list) and n.get("images") else "")),
            "url": f"https://just.edu.bd/news/{clean_str(n.get('slug'))}" if n.get("slug") else "https://just.edu.bd/news",
        }
        for n in raw_news
        if clean_str(n.get("title"))
    ]

    events = [
        {
            "id": e.get("_id"),
            "title": clean_str(e.get("title")),
            "subtitle": clean_str(e.get("subtitle")),
            "date": safe_date(e.get("date")),
            "pinned": bool(e.get("pin")),
            "summary": strip_html(e.get("content"))[:420],
            "url": f"https://just.edu.bd/events/{e.get('_id')}" if e.get("_id") else "https://just.edu.bd/events",
        }
        for e in raw_events
        if clean_str(e.get("title"))
    ]
    events.sort(key=lambda x: x["date"], reverse=True)

    seminars = [
        {
            "id": s.get("_id"),
            "title": clean_str(s.get("title") or s.get("topic") or strip_html(s.get("raw", ""))),
            "date": safe_date(s.get("date") or s.get("held_on") or s.get("createdAt")),
            "venue": clean_str(s.get("venue") or s.get("location") or s.get("organizer")),
            "kind": "seminar",
        }
        for s in raw_seminars
        if clean_str(s.get("title") or s.get("topic") or s.get("raw"))
    ]

    workshops = [
        {
            "id": w.get("_id"),
            "title": clean_str(w.get("title") or w.get("topic") or strip_html(w.get("raw", ""))),
            "date": safe_date(w.get("date") or w.get("held_on") or w.get("createdAt")),
            "venue": clean_str(w.get("venue") or w.get("location") or w.get("organizer")),
            "kind": "workshop",
        }
        for w in raw_workshops
        if clean_str(w.get("title") or w.get("topic") or w.get("raw"))
    ]

    calendar = [
        {"id": c.get("_id"), "title": clean_str(c.get("title")), "date": safe_date(c.get("date"))}
        for c in raw_calendar
        if clean_str(c.get("title"))
    ]
    calendar.sort(key=lambda x: x["date"])

    downloads = [
        {
            "id": d.get("_id"),
            "title": clean_str(d.get("title") or d.get("name")),
            "file": clean_url(d.get("file") or d.get("link") or d.get("file_src") or d.get("url")),
            "category": clean_str(d.get("category") or d.get("type")),
        }
        for d in raw_downloads
        if clean_str(d.get("title") or d.get("name"))
    ]

    ticker = [
        {"title": clean_str(t.get("news")), "link": clean_url(t.get("link"))}
        for t in raw_ticker
        if clean_str(t.get("news"))
    ]

    print("6) Fetching OpenAlex bibliometrics, trends, topics, venues, and top works for JUST...")
    inst = get_json(f"{OPENALEX_API}/institutions/{JUST_OA_ID}", headers=OA_HEADERS) or {}
    oa_group = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID}", "group_by": "open_access.is_oa"}, headers=OA_HEADERS) or {}).get("group_by", [])
    type_group = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID}", "group_by": "type"}, headers=OA_HEADERS) or {}).get("group_by", [])
    source_group = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID}", "group_by": "primary_location.source.id"}, headers=OA_HEADERS) or {}).get("group_by", [])
    country_group = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID}", "group_by": "authorships.countries"}, headers=OA_HEADERS) or {}).get("group_by", [])
    collab_inst_group = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID}", "group_by": "authorships.institutions.id"}, headers=OA_HEADERS) or {}).get("group_by", [])

    def map_oa_work(w: dict) -> dict:
        loc = w.get("primary_location") or {}
        src = loc.get("source") or {}
        oa = w.get("open_access") or {}
        doi_raw = w.get("doi") or ""
        doi = re.sub(r"^https?://doi\.org/", "", doi_raw, flags=re.I)
        authors = [a.get("author", {}).get("display_name", "") for a in (w.get("authorships") or [])[:8]]
        authors = [a for a in authors if a]
        just_authors = []
        for a in (w.get("authorships") or []):
            insts = [i.get("id", "") for i in (a.get("institutions") or [])]
            if any(JUST_OA_ID in iid for iid in insts):
                nm = a.get("author", {}).get("display_name", "")
                if nm:
                    just_authors.append(nm)
        topics = [t.get("display_name", "") for t in (w.get("topics") or [])[:4] if t.get("display_name")]
        return {
            "id": w.get("id", "").split("/")[-1],
            "title": clean_str(w.get("title") or w.get("display_name"))[:280],
            "year": w.get("publication_year"),
            "date": w.get("publication_date", ""),
            "citedBy": w.get("cited_by_count", 0),
            "type": clean_str(w.get("type")),
            "isOA": bool(oa.get("is_oa")),
            "oaStatus": clean_str(oa.get("oa_status")),
            "oaUrl": clean_url(oa.get("oa_url") or loc.get("landing_page_url")),
            "doi": doi,
            "venue": clean_str(src.get("display_name"))[:120],
            "authors": authors,
            "justAuthors": just_authors[:6],
            "topics": topics,
            "abstract": reconstruct_abstract(w.get("abstract_inverted_index")),
        }

    top_cited_raw = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID}", "sort": "cited_by_count:desc", "per-page": 120}, headers=OA_HEADERS) or {}).get("results", [])
    recent_raw = (get_json(f"{OPENALEX_API}/works", params={"filter": f"institutions.id:{JUST_OA_ID},publication_year:2024-2026", "sort": "publication_date:desc", "per-page": 120}, headers=OA_HEADERS) or {}).get("results", [])
    seen_oa = set()
    oa_works = []
    for w in top_cited_raw + recent_raw:
        wid = w.get("id")
        if wid and wid not in seen_oa and w.get("title"):
            seen_oa.add(wid)
            oa_works.append(map_oa_work(w))

    counts_by_year = sorted(
        [
            {
                "year": c.get("year"),
                "works": c.get("works_count", 0),
                "oaWorks": c.get("oa_works_count", 0),
                "citations": c.get("cited_by_count", 0),
            }
            for c in (inst.get("counts_by_year") or [])
            if c.get("year") and c.get("year") >= 2012
        ],
        key=lambda x: x["year"],
    )

    topics_list = [
        {
            "name": clean_str(t.get("display_name")),
            "count": t.get("count", 0),
            "field": clean_str((t.get("field") or {}).get("display_name")),
            "domain": clean_str((t.get("domain") or {}).get("display_name")),
            "subfield": clean_str((t.get("subfield") or {}).get("display_name")),
        }
        for t in (inst.get("topics") or [])[:30]
    ]

    top_sources = [
        {"name": clean_str(s.get("key_display_name")), "count": s.get("count", 0)}
        for s in source_group
        if s.get("key_display_name") and s.get("key_display_name") != "unknown"
    ][:20]

    top_countries = [
        {"code": clean_str(c.get("key")), "name": clean_str(c.get("key_display_name")), "count": c.get("count", 0)}
        for c in country_group
        if c.get("key") and c.get("key_display_name")
    ][:18]

    top_collaborators = [
        {"name": clean_str(c.get("key_display_name")), "count": c.get("count", 0)}
        for c in collab_inst_group
        if c.get("key_display_name") and JUST_OA_ID not in str(c.get("key", ""))
    ][:20]

    oa_total_true = next((g["count"] for g in oa_group if g.get("key") == "true"), 0)
    oa_total_false = next((g["count"] for g in oa_group if g.get("key") == "false"), 0)

    type_breakdown = [
        {"type": clean_str(t.get("key_display_name")), "count": t.get("count", 0)}
        for t in type_group[:8]
        if t.get("key_display_name")
    ]

    summary_stats = inst.get("summary_stats") or {}
    openalex_summary = {
        "id": JUST_OA_ID,
        "ror": inst.get("ror", "https://ror.org/04eqvyq94"),
        "worksCount": inst.get("works_count", 0),
        "citedByCount": inst.get("cited_by_count", 0),
        "hIndex": summary_stats.get("h_index", 0),
        "i10Index": summary_stats.get("i10_index", 0),
        "twoYrMeanCitedness": round(float(summary_stats.get("2yr_mean_citedness", 0)), 2),
        "oaWorksCount": oa_total_true,
        "closedWorksCount": oa_total_false,
        "oaPercent": round(100 * oa_total_true / max(1, oa_total_true + oa_total_false), 1),
        "countsByYear": counts_by_year,
        "topics": topics_list,
        "topSources": top_sources,
        "topCountries": top_countries,
        "topCollaborators": top_collaborators,
        "typeBreakdown": type_breakdown,
    }

    print("7) Synthesizing grounded Open Thesis & Research Gaps from real JUST data...")
    gaps = build_grounded_gaps(faculty_records, publications, oa_works, departments)

    print("8) Writing JSON bundles to public/data/...")
    # Notice counts summary
    portal_links = [
        {"name": "JUST Official Website", "url": "https://just.edu.bd/", "desc": "Main university portal"},
        {"name": "Admission Portal", "url": "https://admission.just.edu.bd/", "desc": "Undergraduate & graduate admissions"},
        {"name": "JUST LMS", "url": "https://lms.just.edu.bd/login/", "desc": "Coursework & learning management"},
        {"name": "Controller of Exams", "url": "http://exam.just.edu.bd/", "desc": "Results, transcripts & exam notices"},
        {"name": "Career Portal", "url": "http://career.just.edu.bd/", "desc": "Jobs, recruitment & fellowships"},
        {"name": "Alumni Portal", "url": "https://alumni.just.edu.bd/", "desc": "Connect with JUST graduates worldwide"},
        {"name": "Vehicle Tracking (VTS)", "url": "https://vts.just.edu.bd/", "desc": "Live campus bus & transport tracking"},
        {"name": "Student / Faculty Login", "url": "https://login.just.edu.bd", "desc": "Institutional SSO & portal access"},
        {"name": "Institutional Webmail", "url": "https://mail.google.com/a/just.edu.bd", "desc": "@just.edu.bd Google Workspace"},
        {"name": "Academic Calendar 2026", "url": "https://drive.google.com/file/d/1ZPrW9jhatpgxFYqxc6GGikUk8IL57uMT/view", "desc": "Official academic calendar PDF"},
        {"name": "Prospectus 2026", "url": "https://drive.google.com/file/d/1_LxmHiXCnD5Sfc5KfnyknHuK6Q1rbdeQ/view?usp=sharing", "desc": "University programs & handbook"},
        {"name": "UGC Bangladesh", "url": "http://www.ugc.gov.bd/", "desc": "University Grants Commission"},
    ]

    overview = {
        "scrapedAt": datetime.now(timezone.utc).isoformat(),
        "university": {
            "name": "Jashore University of Science and Technology",
            "shortName": "JUST",
            "bengaliName": "যশোর বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়",
            "established": "January 25, 2007",
            "location": "Jashore-7408, Khulna Division, Bangladesh",
            "area": "45 Acres (Jashore Campus: 35 acres · Jhenaidah Campus: 10 acres)",
            "coordinates": {"lat": 23.2335, "lng": 89.1252},
            "website": "https://just.edu.bd/",
            "ror": openalex_summary["ror"],
            "visionMission": vision_text[:2800],
            "degrees": "B.Sc., M.Sc., Ph.D., B.Sc. Engg., M.Sc. Engg., B.A., M.A., BBA, MBA, B.Pharm., BPT, DVM",
        },
        "odommo71": {
            "name": "Odommo '71",
            "bengaliName": "অদম্য'৭১",
            "year": 2013,
            "sculptor": "Mozai Jibon Sofori",
            "medium": "Cement & Brick",
            "location": "In front of the Administrative Building, JUST Main Campus",
            "height": "21 ft (~6.4 m) — symbolizes 21 February (Language Movement)",
            "raft": "7 Banana Trees — symbolizes the historic 7 March Speech",
            "base": "26 ft Hexagonal Base — symbolizes 26 March (Independence Day)",
            "meaning": "Portrays a young male and female freedom fighter returning victorious on a makeshift raft (vela) propelled by bamboo poles, embodying the indomitable spirit of Bangladesh's 1971 Liberation War.",
        },
        "stats": stats,
        "liveCounts": {
            "faculties": len(faculties),
            "departments": len(departments),
            "facultyProfiles": len(faculty_records),
            "institutes": len(institutes),
            "halls": len(halls),
            "researchCenters": len(research_centers),
            "offices": len(admin_offices),
            "labs": len(labs),
            "clubs": len(clubs),
            "journals": sum(1 for p in publications if p["type"] == "journal"),
            "conferences": sum(1 for p in publications if p["type"] == "conference"),
            "books": sum(1 for p in publications if p["type"] == "book"),
            "patents": sum(1 for p in publications if p["type"] == "patent"),
            "researches": len(researches),
            "fundedProjects": len(official_projects),
            "academicProjects": len(academic_projects),
            "theses": len(theses),
            "industryCollaborations": len(industry),
            "notices": len(notices),
            "events": len(events),
            "seminars": len(seminars),
            "workshops": len(workshops),
            "thesisGaps": len(gaps),
        },
        "faculties": faculties,
        "departments": departments,
        "hallOfFame": hall_of_fame,
        "ticker": ticker,
        "portals": portal_links,
        "openalex": openalex_summary,
    }

    write_json("overview.json", overview)
    write_json("faculty.json", faculty_records)
    # Write lightweight publications index + full archive split for fast initial page render
    write_json("publications-recent.json", publications[:650])
    write_json("publications.json", publications)
    write_json("openalex-works.json", oa_works)
    write_json("projects.json", {
        "officialProjects": official_projects,
        "academicProjects": academic_projects,
        "theses": theses,
        "researches": researches,
        "labs": labs,
        "clubs": clubs,
        "industry": industry,
    })
    write_json("campus.json", {
        "institutes": institutes,
        "halls": halls,
        "researchCenters": research_centers,
        "offices": admin_offices,
        "notices": notices,
        "news": news,
        "events": events,
        "seminars": seminars,
        "workshops": workshops,
        "calendar": calendar,
        "downloads": downloads,
    })
    write_json("gaps.json", gaps)

    # Sanity check: ensure no private fields leaked
    f_txt = (OUT_DIR / "faculty.json").read_text(encoding="utf-8")
    for forbidden in ["index_fingerprint", "thumb_fingerprint", "permanent_address", "present_address", '"signature"']:
        assert forbidden not in f_txt, f"Privacy leak detected: {forbidden}"
    print("\nALL DONE! Privacy assertion passed.")


def build_grounded_gaps(
    faculty: list[dict],
    pubs: list[dict],
    oa_works: list[dict],
    departments: list[dict],
) -> list[dict]:
    """Build curated Open Thesis & Research Gaps grounded directly in real JUST faculty, departments, and papers."""
    gap_specs = [
        {
            "id": "gap-amr-genomics",
            "title": "Whole-Genome Surveillance of Antimicrobial Resistance in Southwest Bangladesh",
            "domain": "Microbiology & Public Health",
            "level": "M.Sc. / Ph.D.",
            "deptAbbrs": ["MB", "GEBT", "BMB", "PHAR"],
            "keywords": ["antimicrobial", "antibiotic", "resistance", "microbio", "bacteria", "genome", "pathogen", "bioinformatics"],
            "statement": "While JUST leads regional microbiology output, longitudinal whole-genome tracking linking aquaculture effluent, poultry farms, and clinical isolates around Jashore and Khulna remains fragmented.",
            "whyMatters": "Southwest Bangladesh hosts dense shrimp/fisheries and livestock corridors where One Health AMR spillover threatens both public health and export economies.",
            "methodology": "Combine selective culturing, MIC profiling, and long-read/short-read WGS pipelines with resistome and plasmid mobility network analysis.",
        },
        {
            "id": "gap-llm-low-resource-bn",
            "title": "Security, Privacy & Hallucination Auditing of Domain-Adapted Bangla LLMs & AI IDEs",
            "domain": "AI, Software Engineering & Cybersecurity",
            "level": "B.Sc. / M.Sc.",
            "deptAbbrs": ["CSE", "EEE", "ASDS"],
            "keywords": ["machine learning", "deep learning", "nlp", "llm", "security", "privacy", "software", "bangla", "artificial intelligence", "neural"],
            "statement": "Recent JUST software engineering and AI studies examine LLM-native IDE security and applied ML, yet standardized adversarial benchmarks for Bangla educational, medical, and civic assistants are missing.",
            "whyMatters": "Students and local institutions are rapidly adopting AI coding and decision tools without local privacy guarantees or Bangla factual-accuracy evaluations.",
            "methodology": "Design paired prompt-injection and leakage test suites, fine-tune compact open-weight models, and evaluate retrieval-grounded accuracy against human rubrics.",
        },
        {
            "id": "gap-perovskite-stability",
            "title": "Moisture-Stable Lead-Free Double Perovskites Under Tropical Humidity",
            "domain": "Materials Physics & Renewable Energy",
            "level": "M.Sc. / Ph.D.",
            "deptAbbrs": ["PHY", "CHEM", "EEE", "ChE"],
            "keywords": ["perovskite", "photovoltaic", "solar", "thermoelectric", "dft", "bandgap", "material", "optoelectronic", "photocatal"],
            "statement": "DFT screening at JUST has identified promising lead-free halide double perovskites; experimental synthesis, encapsulation, and accelerated humidity aging remain wide-open follow-ups.",
            "whyMatters": "High ambient humidity and monsoon heat in Bangladesh rapidly degrade conventional perovskite cells, limiting practical solar adoption.",
            "methodology": "Couple corrected-bandgap DFT/GW screening with solution synthesis, XRD/UV-Vis characterization, and controlled 85% RH stability protocols.",
        },
        {
            "id": "gap-heavy-metal-biosorption",
            "title": "Pilot-Scale Hybrid Biosorption–Photocatalysis for Textile Dye & Heavy Metal Effluents",
            "domain": "Environmental Engineering & Water",
            "level": "B.Sc. / M.Sc.",
            "deptAbbrs": ["EST", "ChE", "CHEM", "TE"],
            "keywords": ["adsorption", "biosorption", "wastewater", "heavy metal", "dye", "photocatal", "water", "pollution", "arsenic", "textile"],
            "statement": "JUST researchers produce strong batch-scale adsorption and photocatalysis data, yet continuous-flow column reactors using agricultural waste under real multi-contaminant textile effluent are underexplored.",
            "whyMatters": "Industrial clusters and arsenic-affected aquifers across Bangladesh urgently need low-cost, regenerable treatment units that operate outside idealized lab waters.",
            "methodology": "Characterize locally sourced biochars/nanocomposites, run breakthrough-curve column trials on real effluents, and perform techno-economic + regeneration cycle analysis.",
        },
        {
            "id": "gap-aquaculture-probiotics",
            "title": "AI-Assisted Disease Early Warning & Synbiotic Feeds for Climate-Resilient Aquaculture",
            "domain": "Fisheries & Marine Bioscience",
            "level": "B.Sc. / M.Sc. / Ph.D.",
            "deptAbbrs": ["FMB", "MB", "GEBT", "CSE"],
            "keywords": ["aquaculture", "fish", "shrimp", "probiotic", "microbiota", "feed", "disease", "marine", "salinity"],
            "statement": "Strong work exists on aquaculture nutrition and gut microbiota, yet coupling low-cost IoT water-quality telemetry with predictive disease alerts for Khulna-Jashore farmers remains open.",
            "whyMatters": "Temperature spikes and salinity intrusion cause sudden pond mortality and heavy losses for smallholder fish and shrimp farmers.",
            "methodology": "Integrate longitudinal dissolved-oxygen/pH/salinity sensors with pathogen qPCR baselines and test species-specific synbiotic feed formulations.",
        },
        {
            "id": "gap-medicinal-plants-docking",
            "title": "From In-Silico Docking to Wet-Lab Validation of Native Medicinal Phytochemicals",
            "domain": "Drug Discovery & Pharmacology",
            "level": "B.Pharm. / M.Sc. / Ph.D.",
            "deptAbbrs": ["PHAR", "BMB", "GEBT", "CHEM"],
            "keywords": ["medicinal plant", "docking", "drug discovery", "phytochemical", "molecular dynamics", "antioxidant", "anticancer", "extract", "pharmacology"],
            "statement": "Medicinal plant research and computational drug discovery are JUST's top two OpenAlex topics, creating a clear bridge opportunity from virtual screening to cytotoxicity, ADMET, and enzyme assays.",
            "whyMatters": "Closing the computational-to-experimental loop elevates publication impact and unlocks patentable lead compounds from Bangladesh's flora.",
            "methodology": "Prioritize top candidates via molecular dynamics + MM-PBSA, then verify target binding, LC-MS compound identity, and cell-line bioactivity.",
        },
        {
            "id": "gap-food-fortification",
            "title": "Shelf-Stable Value-Added Foods & Micronutrient Bioavailability from Regional Crops",
            "domain": "Food Engineering & Nutrition",
            "level": "B.Sc. / M.Sc.",
            "deptAbbrs": ["NFT", "FE", "APPT", "BMB"],
            "keywords": ["food", "nutrition", "nutrient", "shelf", "fermentation", "fortification", "processing", "drying", "crop", "postharvest"],
            "statement": "Extensive proximate nutrient profiling exists for local crops, but post-processing bioavailability, biodegradable active packaging, and glycemic-index clinical testing need deeper investigation.",
            "whyMatters": "Jashore is a major agricultural hub; reducing post-harvest loss and formulating nutrient-dense foods directly strengthens rural livelihoods and nutrition.",
            "methodology": "Optimize mild drying/fermentation parameters via response surface methodology, test sensory shelf life, and assess in-vitro digestion kinetics.",
        },
        {
            "id": "gap-smart-grid-renewable",
            "title": "Microgrid Hosting Capacity & Demand Forecasting for Rural Southwest Bangladesh",
            "domain": "Power Systems & IoT",
            "level": "B.Sc. / M.Sc.",
            "deptAbbrs": ["EEE", "IPE", "CSE"],
            "keywords": ["power", "energy", "grid", "microgrid", "iot", "renewable", "solar", "battery", "control", "electric"],
            "statement": "As rooftop solar and irrigation pumps expand across Jashore's agricultural belt, voltage stability, load-shedding resilience, and battery dispatch optimization need empirical feeder-level modeling.",
            "whyMatters": "Reliable decentralized clean power cuts diesel irrigation costs and improves cold-storage resilience for local vegetable and flower growers.",
            "methodology": "Gather feeder demand profiles, train probabilistic short-term load forecasters, and validate control strategies via hardware-in-the-loop simulation.",
        },
        {
            "id": "gap-biomedical-diagnostics",
            "title": "Affordable Point-of-Care Biosensors & Explainable Medical Imaging for District Hospitals",
            "domain": "Biomedical Engineering & Health",
            "level": "B.Sc. / M.Sc.",
            "deptAbbrs": ["BME", "CSE", "EEE", "NHS"],
            "keywords": ["biomedical", "sensor", "biosensor", "imaging", "ecg", "mri", "x-ray", "diagnostic", "health", "clinical", "medical"],
            "statement": "Many medical AI studies rely purely on western public datasets; locally curated, ethically approved Bangladesh clinical datasets and explainable low-cost screening tools remain scarce.",
            "whyMatters": "District and upazila clinics face specialist shortages where interpretable, smartphone-compatible screening tools can accelerate early triage.",
            "methodology": "Partner with regional clinics for anonymized pilot data, benchmark lightweight explainable models, and measure clinician usability and calibration error.",
        },
        {
            "id": "gap-textile-circular",
            "title": "Closed-Loop Waterless Dyeing & Bio-Degradable Cellulose Fibers",
            "domain": "Sustainable Textiles & Polymers",
            "level": "B.Sc. / M.Sc.",
            "deptAbbrs": ["TE", "ChE", "EST"],
            "keywords": ["textile", "dye", "fiber", "cotton", "fabric", "polymer", "spinning", "garment", "sustainable", "waste"],
            "statement": "Textile fiber modification is among JUST's strongest OpenAlex clusters; scaling low-salt/natural dyeing and upcycling garment cutting waste into technical composites remain high-impact gaps.",
            "whyMatters": "Global EU/US apparel sustainability mandates require Bangladesh's export textile sector to cut water, carbon, and synthetic dye discharge sharply.",
            "methodology": "Benchmark colorfastness, tensile durability, and life-cycle carbon/water footprint of modified natural fibers against conventional reactive dyeing.",
        },
        {
            "id": "gap-climate-delta",
            "title": "Compound Salinity–Waterlogging Risk Mapping in Coastal Khulna–Jashore",
            "domain": "Climate & Disaster Management",
            "level": "B.Sc. / M.Sc. / Ph.D.",
            "deptAbbrs": ["CDM", "EST", "ASDS", "MATH"],
            "keywords": ["climate", "salinity", "flood", "disaster", "gis", "remote sensing", "drought", "coastal", "agriculture", "waterlogging"],
            "statement": "Satellite-based land-use studies often examine single hazards; combining multi-decadal SAR/optical imagery with household adaptation surveys captures compounding Bhairab–Kobadak waterlogging and salinity stress.",
            "whyMatters": "Seasonal waterlogging around Jashore's river basins displaces thousands and shifts cropping calendars unpredictably.",
            "methodology": "Fuse Sentinel-1/2 time series with CMIP6 downscaled projections and household vulnerability indices to map actionable adaptation zones.",
        },
        {
            "id": "gap-fintech-sme",
            "title": "Digital Supply-Chain Finance & Green Credit Adoption Among Regional Agro-SMEs",
            "domain": "Business, Economics & Data Science",
            "level": "BBA / MBA / M.Sc.",
            "deptAbbrs": ["AIS", "MGT", "FB", "MKT", "ASDS"],
            "keywords": ["finance", "banking", "marketing", "sustainability", "supply chain", "fintech", "governance", "sme", "business", "economic"],
            "statement": "Empirical evidence on how mobile financial services, climate insurance, and ESG disclosures influence credit access and profitability in Jashore's agro-business and floriculture SMEs is limited.",
            "whyMatters": "Bridging data-driven business research with regional enterprise unlocks inclusive financing and climate-resilient supply chains.",
            "methodology": "Conduct stratified surveys across regional SMEs, apply panel regression / structural equation modeling, and derive policy briefs for local lenders.",
        },
    ]

    gaps = []
    dept_abbr_map = {d["abbr"].upper(): d for d in departments}

    for spec in gap_specs:
        kws = [k.lower() for k in spec["keywords"]]
        allowed = {a.upper() for a in spec["deptAbbrs"]}

        # Score real JUST faculty by dept + research interest + bio + qualification matches
        scored_fac = []
        for f in faculty:
            blob = " ".join([
                " ".join(f.get("researchInterests", [])),
                f.get("bio", ""),
                f.get("qualification", ""),
            ]).lower()
            hits = sum(1 for k in kws if k in blob)
            dept_bonus = 2 if f["deptAbbr"].upper() in allowed else 0
            if hits > 0 or (dept_bonus and (f["journalCount"] + f["projectCount"]) >= 5):
                score = hits * 3 + dept_bonus + min(4, (f["journalCount"] + f["conferenceCount"]) // 8)
                scored_fac.append((score, hits, f))
        scored_fac.sort(key=lambda x: (x[0], x[2]["journalCount"]), reverse=True)
        matched_sup = [
            {
                "username": f["username"],
                "name": f["name"],
                "designation": f["designation"],
                "deptAbbr": f["deptAbbr"],
                "deptName": f["deptName"],
                "journalCount": f["journalCount"],
                "image": f["image"],
            }
            for _, _, f in scored_fac[:5]
        ]

        # Match real JUST papers & OpenAlex works
        matched_papers = []
        for w in oa_works:
            wblob = (w["title"] + " " + " ".join(w["topics"])).lower()
            if any(k in wblob for k in kws):
                matched_papers.append({
                    "title": w["title"],
                    "year": w["year"],
                    "venue": w["venue"],
                    "citedBy": w["citedBy"],
                    "doi": w["doi"],
                    "link": f"https://doi.org/{w['doi']}" if w["doi"] else w["oaUrl"],
                    "source": "openalex",
                })
            if len(matched_papers) >= 4:
                break
        if len(matched_papers) < 4:
            for p in pubs:
                pblob = (p["title"] + " " + p["venue"]).lower()
                if any(k in pblob for k in kws):
                    matched_papers.append({
                        "title": p["title"],
                        "year": p["year"],
                        "venue": p["venue"],
                        "citedBy": None,
                        "doi": p["doi"],
                        "link": p["link"],
                        "source": "just",
                    })
                if len(matched_papers) >= 4:
                    break

        gaps.append({
            "id": spec["id"],
            "title": spec["title"],
            "domain": spec["domain"],
            "level": spec["level"],
            "deptAbbrs": [a for a in spec["deptAbbrs"] if a.upper() in dept_abbr_map] or spec["deptAbbrs"],
            "keywords": spec["keywords"],
            "statement": spec["statement"],
            "whyMatters": spec["whyMatters"],
            "methodology": spec["methodology"],
            "supervisors": matched_sup,
            "relatedPapers": matched_papers,
            "isCurated": True,
        })
    return gaps


if __name__ == "__main__":
    main()
