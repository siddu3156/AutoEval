"""
AutoEval FastAPI server – updated with database, auth and all routes.
"""
import os, pathlib, shutil, base64, uuid
os.environ['FLAGS_use_mkldnn'] = '0'
os.environ['PADDLE_DISABLE_ONEDNN'] = '1'

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from io import BytesIO
from PIL import Image
from pdf2image import convert_from_bytes

# DB init
from database import init_db, get_db, Base, engine
import models   # noqa – registers models

# Routers
from routes.auth_routes import router as auth_router
from routes.exam_routes import router as exam_router
from routes.eval_routes import router as eval_router
from routes.folder_routes import router as folder_router
from routes.report_routes import router as report_router

# AI utils (preserved)
from Utils.segmentation import segment_lines_and_find_diagrams
from Utils.ocr import ocr_from_image
from Utils.similarity import text_similarity
from Utils.image_similarity import image_similarity

import numpy as np

app = FastAPI(title="AutoEval API", version="2.0.0")

# ── Poppler path (Windows) ─────────────────────────────────────────────────
POPPLER_PATH = r"C:\Users\Siddaling\AppData\Local\Microsoft\WinGet\Packages\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\poppler-25.07.0\Library\bin"

BASE_DIR = pathlib.Path(__file__).parent.resolve()
OUTPUT_BASE = BASE_DIR / "output"
OUTPUT_BASE.mkdir(exist_ok=True)

# ── CORS ───────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True,
)

# ── Include routers ────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(exam_router)
app.include_router(eval_router)
app.include_router(folder_router)
app.include_router(report_router)


@app.on_event("startup")
def startup():
    # Create all database tables
    Base.metadata.create_all(bind=engine)
    print("[Server] Database initialized at backend/autoeval.db")


@app.get("/health")
def health():
    return {"status": "ok", "version": "2.0.0"}


# ── Legacy /ocr endpoint (for OCR Review page) ─────────────────────────────
@app.post("/ocr")
async def extract_ocr(file: UploadFile = File(...)):
    """Extract text from a PDF or image using PaddleOCR."""
    request_id = str(uuid.uuid4())
    request_output = OUTPUT_BASE / request_id
    request_output.mkdir(parents=True, exist_ok=True)
    try:
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        pages_data = []
        fname = file.filename or ""
        if fname.lower().endswith(".pdf"):
            page_images = convert_from_bytes(content, poppler_path=POPPLER_PATH, dpi=200)
        elif fname.lower().endswith(".docx"):
            from docx import Document
            import io as _io
            doc = Document(_io.BytesIO(content))
            text = " ".join(p.text for p in doc.paragraphs if p.text.strip())
            return JSONResponse(content={"pages": [{"page": 1, "text": text, "image": ""}], "total_pages": 1})
        else:
            img = Image.open(BytesIO(content)).convert("RGB")
            page_images = [img]

        for page_idx, page_pil in enumerate(page_images):
            page_path = str(request_output / f"page_{page_idx}.png")
            page_pil.convert("RGB").save(page_path, "PNG")
            text = ocr_from_image(page_path)
            buf = BytesIO()
            page_pil.save(buf, format="PNG")
            encoded = base64.b64encode(buf.getvalue()).decode("utf-8")
            pages_data.append({"page": page_idx + 1, "text": text, "image": encoded})

        return JSONResponse(content={"pages": pages_data, "total_pages": len(pages_data)})
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        shutil.rmtree(str(request_output), ignore_errors=True)


# ── Legacy /similarity endpoint ────────────────────────────────────────────
@app.post("/similarity")
async def similarity(
    answer_key_text: str = Form(...),
    answer_key_diagram: UploadFile = File(...),
    answer_sheets: UploadFile = File(...),
):
    request_id = str(uuid.uuid4())
    request_output = OUTPUT_BASE / request_id
    request_output.mkdir(parents=True, exist_ok=True)
    try:
        key_diag_bytes = await answer_key_diagram.read()
        sheets_bytes   = await answer_sheets.read()

        def to_pages(data, filename):
            if filename.lower().endswith(".pdf"):
                return convert_from_bytes(data, poppler_path=POPPLER_PATH, dpi=200)
            else:
                return [Image.open(BytesIO(data)).convert("RGB")]

        ref_pages = to_pages(key_diag_bytes, answer_key_diagram.filename or "ref.pdf")
        stu_pages = to_pages(sheets_bytes,   answer_sheets.filename   or "stu.pdf")

        texts, ocr_statuses = [], []
        for idx, page in enumerate(stu_pages):
            page_path = str(request_output / f"sheet0_page{idx}.png")
            page.convert("RGB").save(page_path, "PNG")
            if idx == 0:
                ocr_text = ocr_from_image(page_path)
                texts.append(ocr_text)
                ocr_statuses.append("ok" if ocr_text else "empty")

        ref_np = np.array(ref_pages[0].convert("RGB"))
        stu_np = np.array(stu_pages[0].convert("RGB"))

        _, ref_diag_folder = segment_lines_and_find_diagrams(ref_np, str(request_output / "ref"), min_height_threshold=30, padding=10)
        _, stu_diag_folder = segment_lines_and_find_diagrams(stu_np, str(request_output / "stu"), min_height_threshold=30, padding=10)

        ref_diag_imgs, stu_diag_imgs = [], []
        if ref_diag_folder and os.path.exists(ref_diag_folder):
            for f in os.listdir(ref_diag_folder):
                if f.endswith(".png"):
                    ref_diag_imgs.append(Image.open(os.path.join(ref_diag_folder, f)).convert("RGB"))
        if stu_diag_folder and os.path.exists(stu_diag_folder):
            for f in os.listdir(stu_diag_folder):
                if f.endswith(".png"):
                    stu_diag_imgs.append(Image.open(os.path.join(stu_diag_folder, f)).convert("RGB"))

        diag_scores = []
        if ref_diag_imgs and stu_diag_imgs:
            diag_scores = image_similarity(ref_diag_imgs[0], stu_diag_imgs)
        diag_score = float(max(diag_scores)) if diag_scores else 0.0
        diag_status = "ok" if diag_score > 0 else "no_diagram"

        text_sims = []
        for t in texts:
            score = text_similarity(answer_key_text, t) if t else 0.0
            text_sims.append(score)

        # Encode images
        best_diag = stu_diag_imgs[0] if stu_diag_imgs else None
        text_imgs = []
        fallback_path = str(request_output / "sheet0_page0.png")
        if os.path.exists(fallback_path):
            text_imgs.append(Image.open(fallback_path).convert("RGB"))

        response_data = {}
        for i in range(len(text_sims)):
            encoded_diag = ""
            if best_diag:
                buf = BytesIO(); best_diag.save(buf, "PNG")
                encoded_diag = base64.b64encode(buf.getvalue()).decode()
            encoded_text = ""
            if i < len(text_imgs):
                buf = BytesIO(); text_imgs[i].save(buf, "PNG")
                encoded_text = base64.b64encode(buf.getvalue()).decode()
            ocr_text = texts[i] if texts[i] else f"[OCR: {ocr_statuses[i]}] [Diagram: {diag_status}]"
            response_data[i] = [text_sims[i], diag_score, ocr_text, encoded_diag, encoded_text]

        return JSONResponse(content=response_data)
    finally:
        shutil.rmtree(str(request_output), ignore_errors=True)
