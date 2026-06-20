from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from resume_parser import parse_resume_to_file


BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "profile.json"
DEFAULT_RESUME = BASE_DIR / "resume.pdf"
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="AI/ML Engineer Portfolio")


def ensure_profile_data() -> None:
    if DATA_PATH.exists():
        return
    if DEFAULT_RESUME.exists():
        parse_resume_to_file(DEFAULT_RESUME, DATA_PATH)


@app.get("/")
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/profile")
def profile() -> FileResponse:
    ensure_profile_data()
    if not DATA_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Profile data not found. Run `python resume_parser.py --input resume.pdf` first.",
        )
    return FileResponse(DATA_PATH, media_type="application/json")


@app.head("/resume.pdf")
@app.get("/resume.pdf")
def resume_download() -> FileResponse:
    if not DEFAULT_RESUME.exists():
        raise HTTPException(status_code=404, detail="resume.pdf was not found in the project root.")
    return FileResponse(DEFAULT_RESUME, media_type="application/pdf", filename="Ram_Kandalkar_Resume.pdf")


app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
