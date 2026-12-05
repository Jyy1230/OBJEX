"""Inspect generated report PDFs with the available PyMuPDF verifier (no app dependency)."""
import json
import sys
from pathlib import Path
import fitz

root = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ruang-report-pdf')
manifest = json.loads((root / 'manifest.json').read_text())
for item in manifest:
    document = fitz.open(root / item['filename'])
    assert (1 <= len(document) <= 3 if item.get('allowMultiple') else len(document) == 1), (item['filename'], 'Unexpected pagination', len(document))
    page = document[0]
    text = ''.join(p.get_text() for p in document)
    assert all(len(p.get_text().strip()) > 40 for p in document), (item['filename'], 'Blank page')
    assert 'Next step' in document[-1].get_text() and 'Make room for care.' in document[-1].get_text(), (item['filename'], 'Footer detached')
    assert abs(page.rect.width - 595.28) < 1 and abs(page.rect.height - 841.89) < 1
    assert ' '.join(item['name'].split()) in ' '.join(text.split()), (item['filename'], 'Missing equipment title')
    for label in ['Equipment details', 'Recorded measurements', 'Fit result & room layout', 'Price & supplier', 'Next step', 'Make room for care.']:
        assert label in text, (item['filename'], 'Missing section', label)
    for label in ['Skip to content', 'View supplier', 'Download summary', 'Copy summary', 'Print / Save as PDF', 'Optional AI preparation summary', 'Text size:']:
        assert label not in text, (item['filename'], 'Web UI leaked', label)
    if item.get('status'):
        assert item['status'] in text, (item['filename'], 'Incorrect saved status')
    if item['expectLink']:
        assert any(link.get('uri', '').startswith(('https://', 'http://')) for link in page.get_links()), (item['filename'], 'Missing supplier link')
    else:
        assert 'Not available' in text and '—' in text
    # Verify glyph bounds remain within the named @page 16 mm margins.
    words = [word for p in document for word in p.get_text('words')]
    assert words
    for x0, y0, x1, y1, *_ in words:
        assert x0 >= 44 and y0 >= 44 and x1 <= page.rect.width - 44 and y1 <= page.rect.height - 44, (item['filename'], 'Content exceeds page margins', (x0, y0, x1, y1))
    # Distinct text lines must not occupy overlapping physical rectangles.
    for checked_page in document:
        lines = []
        for block in checked_page.get_text('dict')['blocks']:
            for line in block.get('lines', []):
                if ''.join(span['text'] for span in line['spans']).strip():
                    lines.append(fitz.Rect(line['bbox']))
        for i, a in enumerate(lines):
            for b in lines[i+1:]:
                intersection = a & b
                assert intersection.is_empty or intersection.width < 1 or intersection.height < 1, (item['filename'], 'Overlapping text lines', a, b)
    if item['filename'] == 'desktop-wc-001.pdf':
        page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3)).save(root / 'sample-render.png')
print(f'PASS: {len(manifest)} actual A4 PDFs: single-page standard reports and bounded longer summaries, 16 mm margins, no overlapping text or web controls, expected data/statuses and clickable supplier links.')
