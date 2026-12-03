import os
os.environ['FLAGS_use_mkldnn'] = '0'
os.environ['PADDLE_DISABLE_ONEDNN'] = '1'

import sys
sys.path.insert(0, 'backend')

POPPLER = r'C:\Users\Siddaling\AppData\Local\Microsoft\WinGet\Packages\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\poppler-25.07.0\Library\bin'

print('Importing PaddleOCR 2.9.1...')
from paddleocr import PaddleOCR
ocr = PaddleOCR(use_angle_cls=True, lang='en', use_gpu=False, show_log=False)
print('PaddleOCR initialized OK')

from pdf2image import convert_from_path
pages = convert_from_path('SampleDataset/Sample1.pdf', poppler_path=POPPLER, dpi=200)
page = pages[0].convert('RGB')
os.makedirs('backend/output', exist_ok=True)
test_path = 'backend/output/_paddle_test.png'
page.save(test_path, 'PNG')
print(f'Test image saved: {page.size}')

result = ocr.ocr(test_path, cls=True)
texts = []
if result and result[0]:
    for line in result[0]:
        if line and len(line) >= 2 and line[1][1] > 0.4:
            texts.append(line[1][0])

print(f'Texts extracted: {len(texts)}')
for i, t in enumerate(texts[:15]):
    print(f'  [{i}] {t}')

os.remove(test_path)
print('\nPASS: PaddleOCR 2.9.1 working')
