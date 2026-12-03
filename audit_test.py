import sys, os, shutil, numpy as np
sys.path.insert(0, 'backend')

POPPLER = r'C:\Users\Siddaling\AppData\Local\Microsoft\WinGet\Packages\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\poppler-25.07.0\Library\bin'
OUT = 'backend/output/audit_test'
os.makedirs(OUT, exist_ok=True)

results = {}

# STEP 1: PDF conversion
try:
    from pdf2image import convert_from_path
    pages = convert_from_path('SampleDataset/Sample1.pdf', poppler_path=POPPLER, dpi=200)
    page = pages[0].convert('RGB')
    page_path = os.path.join(OUT, 'page0.png')
    page.save(page_path, 'PNG')
    results['PDF'] = f'PASS ({len(pages)} page, {page.size})'
except Exception as e:
    results['PDF'] = f'FAIL: {e}'
    sys.exit(1)

# STEP 2: Segmentation + Diagram
try:
    from Utils.segmentation import segment_lines_and_find_diagrams
    page_np = np.array(page)
    seg_folder, diag_folder = segment_lines_and_find_diagrams(page_np, output_folder=OUT, min_height_threshold=30, padding=10)
    texts_found = os.listdir(os.path.join(OUT, 'texts')) if os.path.exists(os.path.join(OUT, 'texts')) else []
    diags_found = os.listdir(diag_folder) if diag_folder and os.path.exists(diag_folder) else []
    results['Segmentation'] = f'PASS ({len(texts_found)} text crops)' if texts_found else 'PARTIAL (0 text crops - will use page fallback)'
    results['Diagram'] = f'PASS ({diags_found})' if diags_found else 'FAIL (0 diagrams)'
except Exception as e:
    results['Segmentation'] = f'FAIL: {e}'
    results['Diagram'] = 'FAIL (segmentation error)'

# STEP 3: EasyOCR
try:
    from Utils.ocr import ocr_from_image
    text = ocr_from_image(page_path)
    results['EasyOCR'] = f'PASS ({len(text)} chars)' if len(text) > 20 else f'FAIL ({len(text)} chars)'
    print('OCR sample:', text[:200].encode('ascii', errors='replace').decode())
except Exception as e:
    text = ''
    results['EasyOCR'] = f'FAIL: {e}'

# STEP 4: SBERT
try:
    from Utils.similarity import text_similarity
    ref = 'Gradient descent is an optimization algorithm used in machine learning to train neural networks by minimizing loss.'
    score = text_similarity(ref, text)
    results['SBERT'] = f'PASS (score={score:.4f})' if score >= 0 else f'FAIL'
except Exception as e:
    results['SBERT'] = f'FAIL: {e}'

# STEP 5: CLIP
try:
    from PIL import Image as PILImage
    from Utils.image_similarity import image_similarity
    if diags_found:
        d_img = PILImage.open(os.path.join(diag_folder, diags_found[0])).convert('RGB')
        r_img = PILImage.open(page_path).convert('RGB')
        scores = image_similarity(r_img, [d_img])
        results['CLIP'] = f'PASS (score={scores[0]:.4f})'
    else:
        results['CLIP'] = 'FAIL (no diagram to compare)'
except Exception as e:
    results['CLIP'] = f'FAIL: {e}'

# Cleanup
shutil.rmtree(OUT, ignore_errors=True)

print()
print('=' * 50)
print('FINAL AUDIT RESULTS')
print('=' * 50)
for k, v in results.items():
    print(f'{k:<20}: {v}')
