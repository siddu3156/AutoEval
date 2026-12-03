import cv2
import numpy as np
import os
import shutil


def correct_tilt(image):
    """Corrects tilt using Hough Line Transform."""
    try:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(gray, 50, 150, apertureSize=3)
        lines = cv2.HoughLines(edges, 1, np.pi / 180, 100)
        if lines is not None:
            angles = []
            for line in lines:
                rho, theta = line[0]
                angle = theta * 180 / np.pi
                if 80 < angle < 100:
                    angles.append(90 - angle)
            if angles:
                avg_angle = np.mean(angles)
                h, w = image.shape[:2]
                M = cv2.getRotationMatrix2D((w // 2, h // 2), avg_angle, 1.0)
                return cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_LINEAR)
    except Exception as e:
        print(f"[Seg] Tilt correction failed: {e}")
    return image


def extract_diagram(img_path, output_folder, diagram_count=0):
    """
    Detect and save a diagram from the text-removed image.

    Uses bounding box of ALL remaining ink pixels (after text is blanked white).
    Morphological dilation merges nearby strokes so multi-element diagrams
    (leaf body + labels + arrows) are treated as one region.
    """
    try:
        img = cv2.imread(img_path)
        if img is None:
            print(f"[Seg] extract_diagram: cannot read '{img_path}'")
            return diagram_count

        img_h, img_w = img.shape[:2]
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # Ink = pixels darker than 230 (handles light scans / photos)
        _, binary = cv2.threshold(gray, 230, 255, cv2.THRESH_BINARY_INV)

        # Dilate to merge nearby strokes into one blob
        kernel = np.ones((7, 7), np.uint8)
        dilated = cv2.dilate(binary, kernel, iterations=4)

        ys, xs = np.where(dilated > 0)
        if len(ys) < 300:
            print(f"[Seg] Only {len(ys)} ink pixels — no diagram found")
            return diagram_count

        y1, y2 = int(np.min(ys)), int(np.max(ys))
        x1, x2 = int(np.min(xs)), int(np.max(xs))
        bbox_w, bbox_h = x2 - x1, y2 - y1

        print(f"[Seg] Ink bbox: {bbox_w}x{bbox_h} px  page: {img_w}x{img_h} px")

        # Diagram must span at least 10% of both page dimensions
        if bbox_w > img_w * 0.10 and bbox_h > img_h * 0.10:
            pad = 25
            crop = img[max(0, y1 - pad):min(img_h, y2 + pad),
                       max(0, x1 - pad):min(img_w, x2 + pad)]
            os.makedirs(output_folder, exist_ok=True)
            out_path = os.path.join(output_folder, f"diagram_{diagram_count}.png")
            cv2.imwrite(out_path, crop)
            print(f"[Seg] Diagram {diagram_count} saved -> {out_path}")
            diagram_count += 1
        else:
            print(f"[Seg] Diagram bbox too small ({bbox_w}x{bbox_h}) — skipped")

    except Exception as e:
        print(f"[Seg] Diagram extraction error: {e}")

    return diagram_count


def segment_lines_and_find_diagrams(
    img,
    output_folder="output",
    min_height_threshold=30,
    padding=10,
    min_contour_width=5000,
):
    """
    Segments handwritten text lines and extracts diagram regions.
    All file I/O is rooted at output_folder — safe for concurrent requests.
    """
    diagram_count = 0
    text_count = 0

    try:
        segmented_folder = os.path.join(output_folder, "segmented_lines")
        diagram_folder   = os.path.join(output_folder, "diagrams")
        texts_folder     = os.path.join(output_folder, "texts")

        if os.path.exists(segmented_folder):
            shutil.rmtree(segmented_folder)

        for d in (output_folder, segmented_folder, diagram_folder, texts_folder):
            os.makedirs(d, exist_ok=True)

        # PIL gives RGB, OpenCV needs BGR
        img = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
        img_h, img_w = img.shape[:2]
        cv2.imwrite(os.path.join(output_folder, "original_image.png"), img)

        img = correct_tilt(img)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        binary = cv2.adaptiveThreshold(
            gray, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY_INV,
            15, 10,
        )

        # Row ink density
        hist = np.sum(binary, axis=1)

        # ── ADAPTIVE threshold: 8% of max row density, minimum 3 000 ─────────
        # Replaces the hardcoded 50 000 that broke on many scan resolutions.
        max_density = max(int(np.max(hist)), 1)
        threshold   = max(3000, int(max_density * 0.08))
        print(f"[Seg] threshold={threshold}  max_density={max_density}  page={img_w}x{img_h}")

        rows_above = np.where(hist > threshold)[0]
        print(f"[Seg] {len(rows_above)} rows above threshold")

        # Group consecutive rows into line segments
        line_segments = []
        if len(rows_above) > 0:
            start = rows_above[0]
            for i in range(1, len(rows_above)):
                if rows_above[i] - rows_above[i - 1] > 10:
                    if rows_above[i - 1] - start >= min_height_threshold:
                        line_segments.append((start, rows_above[i - 1]))
                    start = rows_above[i]
            if rows_above[-1] - start >= min_height_threshold:
                line_segments.append((start, rows_above[-1]))

        print(f"[Seg] {len(line_segments)} text segments found")

        # ── REMOVED the left/right whitespace filter ──────────────────────────
        # It was rejecting ALL segments on many real PDFs (strict >0.90 margin
        # check failed when students wrote close to the left edge).
        filtered_line_segments = line_segments

        # Save individual line images
        for idx, (y_start, y_end) in enumerate(filtered_line_segments):
            y_s = max(0, y_start - 40)
            y_e = min(img_h, y_end + padding)
            cv2.imwrite(os.path.join(segmented_folder, f"line_{idx + 1}.png"),
                        img[y_s:y_e, :])

        print(f"[Seg] {len(filtered_line_segments)} line images saved in '{segmented_folder}'")

        # ── Text-region crop for display ──────────────────────────────────────
        img_copy = img.copy()
        text_bounding_box_path = os.path.join(output_folder, "text_bounding_box.png")

        if filtered_line_segments:
            min_y        = min(s[0] for s in filtered_line_segments)
            max_y        = max(s[1] for s in filtered_line_segments)
            y_text_start = max(0, min_y - 40)
            y_text_end   = min(img_h, max_y + 40)

            # Save the text crop
            text_crop_path = os.path.join(texts_folder, f"text_{text_count}.png")
            cv2.imwrite(text_crop_path, img_copy[y_text_start:y_text_end, :])
            print(f"[Seg] Text region saved -> {text_crop_path}")
            text_count += 1

            # Blank the text area so only the diagram remains
            img_copy[y_text_start:y_text_end, :] = (255, 255, 255)
        else:
            print("[Seg] No text segments — will scan full image for diagram")

        # ── ALWAYS save text_bounding_box.png ─────────────────────────────────
        # Previously only saved when filtered_line_segments was non-empty.
        # This caused extract_diagram to read a non-existent file → 0 diagrams.
        cv2.imwrite(text_bounding_box_path, img_copy)
        print(f"[Seg] Text-removed image saved -> {text_bounding_box_path}")

        # ── Diagram extraction ────────────────────────────────────────────────
        diagram_count = extract_diagram(text_bounding_box_path, diagram_folder, diagram_count)

        return segmented_folder, diagram_folder

    except Exception as e:
        print(f"[Seg] Fatal error: {e}")
        import traceback; traceback.print_exc()
        return None, None
