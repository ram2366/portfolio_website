# AI/ML Engineer Portfolio

A minimal FastAPI portfolio site that reads structured profile data from `data/profile.json`. The JSON is generated from a local PDF or DOCX resume by `resume_parser.py`, then rendered by plain HTML, CSS, and vanilla JavaScript.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Parse the resume

Place the resume at the project root as `resume.pdf`, or pass another file path:

```bash
python resume_parser.py --input resume.pdf --output data/profile.json
```

The generated `data/profile.json` is intentionally editable, so you can correct section names, add links, or replace placeholder metrics such as `[Add metric here]`.

## Run locally

```bash
uvicorn app:app --reload
```

Open `http://127.0.0.1:8000`.

## Files

- `app.py` serves the static site, `/api/profile`, and the downloadable resume.
- `resume_parser.py` extracts profile data from PDF or DOCX resumes.
- `data/profile.json` stores the editable parsed profile.
- `static/index.html`, `static/style.css`, and `static/script.js` render the portfolio without a frontend build step.
