import argparse
import json
import re
from pathlib import Path
from typing import Iterable

from pypdf import PdfReader


SECTION_NAMES = {
    "education": {"EDUCATION"},
    "skills": {"TECHNICALSKILLS", "SKILLS"},
    "work": {"WORKEXPERIENCE", "EXPERIENCE"},
    "research": {"RESEARCHEXPERIENCE"},
    "projects": {"KEYPROJECTS", "PROJECTS"},
}

MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec"
DATE_RANGE_RE = re.compile(
    rf"({MONTHS})\s+\d{{4}}\s*[-\u2013\u2014]\s*(Present|({MONTHS})\s+\d{{4}})",
    re.IGNORECASE,
)
DATE_TAIL_RE = re.compile(rf"({MONTHS})\s+\d{{4}}$", re.IGNORECASE)
EMAIL_RE = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"(\+?\d[\d\s().-]{7,}\d)")
URL_RE = re.compile(r"https?://[^\s|]+")


def extract_text(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        reader = PdfReader(str(path))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if suffix == ".docx":
        try:
            from docx import Document
        except ImportError as exc:
            raise RuntimeError("Install python-docx to parse DOCX resumes.") from exc
        document = Document(str(path))
        return "\n".join(paragraph.text for paragraph in document.paragraphs)
    raise ValueError(f"Unsupported resume format: {path.suffix}. Use PDF or DOCX.")


def normalize_text(text: str) -> str:
    replacements = {
        "\u2022": "-",
        "\u2013": "-",
        "\u2014": "-",
        "\u00a0": " ",
        "\u00b7": "|",
    }
    for old, new in replacements.items():
        text = text.replace(old, new)
    text = text.replace("EDUCA TION", "EDUCATION")
    text = text.replace("T echnology", "Technology")
    text = text.replace("Weights Biases", "Weights & Biases")
    text = text.replace(" ,", ",")
    return text


def clean_phrase(value: str) -> str:
    value = re.sub(r"\s+", " ", value).strip()
    value = re.sub(r"\s+([.,;:])", r"\1", value)
    value = value.replace("..", ".")
    return value


def clean_lines(text: str) -> list[str]:
    normalized = normalize_text(text)
    lines = []
    for raw_line in normalized.splitlines():
        line = re.sub(r"\s+", " ", raw_line).strip()
        if line:
            lines.append(line)
    return lines


def header_key(line: str) -> str:
    return re.sub(r"[^A-Z]", "", line.upper())


def is_header(line: str) -> bool:
    key = header_key(line)
    return any(key in names for names in SECTION_NAMES.values())


def section_positions(lines: list[str]) -> dict[str, int]:
    positions = {}
    for index, line in enumerate(lines):
        key = header_key(line)
        for section, names in SECTION_NAMES.items():
            if key in names and section not in positions:
                positions[section] = index
    return positions


def get_section(lines: list[str], positions: dict[str, int], section: str) -> list[str]:
    if section not in positions:
        return []
    start = positions[section] + 1
    later_positions = [pos for name, pos in positions.items() if name != section and pos > positions[section]]
    end = min(later_positions) if later_positions else len(lines)
    return lines[start:end]


def split_contact(line: str) -> dict:
    email = EMAIL_RE.search(line)
    phone = PHONE_RE.search(line)
    urls = URL_RE.findall(line)
    linkedin = next((url for url in urls if "linkedin.com" in url), "")
    github = next((url for url in urls if "github.com" in url), "")
    return {
        "email": email.group(0) if email else "",
        "phone": clean_phrase(phone.group(1)) if phone else "",
        "linkedin": linkedin,
        "github": github,
        "location": "",
    }


def split_items(value: str) -> list[str]:
    value = value.replace("|", ",")
    return [clean_phrase(item) for item in value.split(",") if item.strip()]


def parse_skills(lines: list[str]) -> list[dict]:
    groups = []
    current = None
    for line in lines:
        if ":" in line:
            label, values = line.split(":", 1)
            current = {"category": label.strip(), "items": split_items(values)}
            groups.append(current)
        elif current:
            current["items"].extend(split_items(line))
    return groups


def split_date_tail(line: str) -> tuple[str, str]:
    range_match = DATE_RANGE_RE.search(line)
    if range_match:
        return clean_phrase(line[: range_match.start()]), clean_phrase(range_match.group(0))
    tail_match = DATE_TAIL_RE.search(line)
    if tail_match:
        return clean_phrase(line[: tail_match.start()]), clean_phrase(tail_match.group(0))
    return clean_phrase(line), ""


def clean_bullet(line: str) -> str:
    value = line[1:].strip() if line.startswith("-") else line.strip()
    return clean_phrase(value)


def parse_experience(lines: list[str], mode: str = "work") -> list[dict]:
    entries = []
    index = 0
    while index < len(lines):
        line = lines[index]
        if not line.startswith("-") and (DATE_RANGE_RE.search(line) or DATE_TAIL_RE.search(line)):
            label, dates = split_date_tail(line)
            index += 1
            second_line = lines[index] if index < len(lines) and not lines[index].startswith("-") else ""
            if second_line:
                index += 1

            bullets = []
            while index < len(lines) and lines[index].startswith("-"):
                bullets.append(clean_bullet(lines[index]))
                index += 1

            if mode == "research":
                role_parts = [part.strip() for part in second_line.split("|") if part.strip()]
                role = clean_phrase(role_parts[0]) if role_parts else "Research Intern"
                company = clean_phrase(label)
                description = [clean_phrase(part) for part in role_parts[1:] + bullets]
            else:
                role = clean_phrase(label)
                company = clean_phrase(second_line)
                description = bullets

            entries.append(
                {
                    "role": role,
                    "company": company,
                    "dates": dates,
                    "location": "",
                    "description": description[:3],
                }
            )
        else:
            index += 1
    return entries


def parse_education(lines: list[str]) -> list[dict]:
    if not lines:
        return []
    institution = clean_phrase(lines[0].replace("BombayMumbai", "Bombay, Mumbai"))
    education = []
    for line in lines[1:]:
        degree, dates = split_date_tail(line)
        if degree:
            education.append(
                {
                    "institution": institution,
                    "degree": clean_phrase(degree),
                    "dates": dates,
                    "location": "Mumbai, India" if "Mumbai" in institution else "",
                }
            )
    return education


def split_project_detail(line: str) -> tuple[str, list[str]]:
    if "|" not in line:
        return line, []
    prefix, tech_blob = line.rsplit(" ", 1) if " " in line else ("", line)
    if "|" not in tech_blob:
        return line, []
    return clean_phrase(prefix), [clean_phrase(item) for item in tech_blob.split("|") if item.strip()]


def extract_metric(lines: Iterable[str]) -> str:
    joined = " ".join(lines)
    patterns = [
        r"\b\d+\+ tools\b",
        r"BLEU-1 score to \d+(?:\.\d+)?",
        r"R2 scores? of \d+(?:\.\d+)?",
        r"\b\d+(?:\.\d+)?\s?%",
        r"\b\d+\+\b",
    ]
    for pattern in patterns:
        match = re.search(pattern, joined, re.IGNORECASE)
        if match:
            return match.group(0)
    return "[Add metric here]"


def parse_projects(lines: list[str]) -> list[dict]:
    projects = []
    index = 0
    while index < len(lines):
        line = lines[index]
        if line.startswith("-"):
            index += 1
            continue
        title, date = split_date_tail(line)
        if not title:
            index += 1
            continue
        index += 1

        detail_line = lines[index] if index < len(lines) and not lines[index].startswith("-") else ""
        subtitle = ""
        stack = []
        if detail_line:
            subtitle, stack = split_project_detail(detail_line)
            index += 1

        bullets = []
        while index < len(lines) and lines[index].startswith("-"):
            bullets.append(clean_bullet(lines[index]))
            index += 1

        description_parts = [part for part in [subtitle] + bullets[:2] if part]
        projects.append(
            {
            "title": clean_phrase(title),
                "date": date,
                "metric": extract_metric(bullets),
            "description": clean_phrase(" ".join(description_parts)),
                "tech_stack": stack,
                "links": [],
            }
        )
    return projects


def generated_summary(title: str, skills: list[dict], projects: list[dict]) -> str:
    primary_skills = []
    for group in skills[:3]:
        primary_skills.extend(group.get("items", [])[:2])
    skill_text = ", ".join(primary_skills[:5])
    project_text = projects[0]["title"] if projects else "applied AI systems"
    return (
        f"{title or 'AI/ML Engineer'} with experience building production-oriented machine learning, "
        f"LLM, computer vision, and analytics systems. Recent work includes {project_text}, with hands-on "
        f"strength across {skill_text or 'Python, model development, and data workflows'}."
    )


def parse_resume(path: str | Path) -> dict:
    resume_path = Path(path)
    lines = clean_lines(extract_text(resume_path))
    positions = section_positions(lines)

    name = lines[0] if lines else ""
    title = lines[1] if len(lines) > 1 and not EMAIL_RE.search(lines[1]) else "AI/ML Engineer"
    title = clean_phrase(title.replace("|", " | "))

    contact_line = next((line for line in lines[:6] if EMAIL_RE.search(line)), "")
    contact = split_contact(contact_line)

    first_section_index = min(positions.values()) if positions else len(lines)
    summary_start = lines.index(contact_line) + 1 if contact_line in lines else 2
    summary_lines = [line for line in lines[summary_start:first_section_index] if not is_header(line)]

    skills = parse_skills(get_section(lines, positions, "skills"))
    projects = parse_projects(get_section(lines, positions, "projects"))
    work = parse_experience(get_section(lines, positions, "work"), mode="work")
    research = parse_experience(get_section(lines, positions, "research"), mode="research")
    education = parse_education(get_section(lines, positions, "education"))

    summary = clean_phrase(" ".join(summary_lines))
    if not summary:
        summary = generated_summary(title, skills, projects)

    return {
        "name": name,
        "title": title,
        "market_badge": "AI / ML Engineer - Open to roles in Europe and India",
        "summary": summary,
        "contact": contact,
        "skills": skills,
        "experience": work + research,
        "projects": projects,
        "education": education,
        "resume_path": "/resume.pdf",
    }


def parse_resume_to_file(input_path: str | Path, output_path: str | Path) -> dict:
    profile = parse_resume(input_path)
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(profile, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")
    return profile


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract structured portfolio data from a resume.")
    parser.add_argument("--input", "-i", default="resume.pdf", help="Path to a PDF or DOCX resume.")
    parser.add_argument("--output", "-o", default="data/profile.json", help="Where to write profile JSON.")
    args = parser.parse_args()

    profile = parse_resume_to_file(args.input, args.output)
    print(f"Wrote {args.output} for {profile.get('name', 'profile')}")


if __name__ == "__main__":
    main()
