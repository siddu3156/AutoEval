"""
PaddleOCR-based OCR module for AutoEval.

Uses PaddleOCR 2.9.1 (PP-OCRv4) which works reliably on Windows CPU.
The reader is a module-level singleton — loaded once on first request.
"""
import os
import cv2
import numpy as np

# Must be set before any paddle import
os.environ['FLAGS_use_mkldnn'] = '0'
os.environ['PADDLE_DISABLE_ONEDNN'] = '1'

_ocr_reader = None


def _get_reader():
    global _ocr_reader
    if _ocr_reader is None:
        print("[OCR] Initialising PaddleOCR (PP-OCRv4) — first run may take ~20 s ...")
        from paddleocr import PaddleOCR
        _ocr_reader = PaddleOCR(
            use_angle_cls=True,
            lang="en",
            use_gpu=False,
            show_log=False,
        )
        print("[OCR] PaddleOCR ready.")
    return _ocr_reader


def _preprocess(image_path: str) -> str:
    """
    Light preprocessing for better OCR accuracy on handwritten pages.
    Writes the preprocessed image in-place (same path) and returns path.
    """
    img = cv2.imread(image_path)
    if img is None:
        return image_path
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    # Denoise
    gray = cv2.fastNlMeansDenoising(gray, h=10)
    # Upscale small images
    h, w = gray.shape
    if w < 1200:
        scale = 1200 / w
        gray = cv2.resize(gray, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_CUBIC)
    # Sharpen
    kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]], dtype=np.float32)
    gray = cv2.filter2D(gray, -1, kernel)
    # Back to BGR for PaddleOCR
    out = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
    cv2.imwrite(image_path, out)
    return image_path


def ocr_from_image(image_path: str, min_confidence: float = 0.4) -> str:
    """
    Run PaddleOCR on a single page image and return the extracted text.
    Returns empty string if OCR fails; never raises.
    """
    try:
        _preprocess(image_path)
        reader = _get_reader()
        result = reader.ocr(image_path, cls=True)
        if not result or not result[0]:
            print(f"[OCR] No text detected in '{os.path.basename(image_path)}'")
            return ""

        lines = []
        for item in result[0]:
            if item and len(item) >= 2:
                text, confidence = item[1][0], item[1][1]
                if confidence >= min_confidence and text.strip():
                    lines.append(text.strip())

        text = " ".join(lines)
        preview = text[:100].encode("ascii", errors="replace").decode()
        print(f"[OCR] {os.path.basename(image_path)}: {len(lines)} segments, "
              f"{len(text)} chars -> '{preview}{'...' if len(text) > 100 else ''}'")
        return text

    except Exception as e:
        print(f"[OCR] Error on '{image_path}': {e}")
        return ""
