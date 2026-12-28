import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
ROOT = Path(__file__).resolve().parent.parent
FPA_DOCX = ROOT / 'source-docs' / 'fpa-tests-2025.docx'
APMO_DOCX = ROOT / 'source-docs' / 'apmo-tickets.docx'
OUT_DIR = ROOT / 'scripts' / 'raw'
OUT_DIR.mkdir(parents=True, exist_ok=True)


def clean_text(text: str) -> str:
    text = text.replace('\u00a0', ' ').replace('\u200b', '')
    lines = [re.sub(r'[ \t]+', ' ', line).strip() for line in text.splitlines()]
    lines = [l for l in lines if l]
    return '\n'.join(lines).strip()


def cell_text(tc) -> str:
    paras = []
    for p in tc.findall('.//w:p', NS):
        t = ''.join(p.itertext())
        if t.strip():
            paras.append(re.sub(r'[ \t]+', ' ', t.replace('\u00a0', ' ')).strip())
    return '\n'.join(paras).strip()


def parse_fpa():
    with zipfile.ZipFile(FPA_DOCX) as z:
        root = ET.fromstring(z.read('word/document.xml'))

    # Collect all table rows in document order across all tables
    all_rows = []
    for tbl in root.findall('.//w:tbl', NS):
        for tr in tbl.findall('./w:tr', NS):
            cells = [cell_text(tc) for tc in tr.findall('./w:tc', NS)]
            if any(cells):
                all_rows.append(cells)

    questions = []
    current = None

    header_re = re.compile(r'^Задание\s*№\s*(\d+)$', re.IGNORECASE)
    select_re = re.compile(
        r'^Выберите\s+(один|несколько)\s+из\s+(\d+)\s+вариантов\s+ответа:?$',
        re.IGNORECASE,
    )
    opt_re = re.compile(r'^(\d+)\)$')

    for cells in all_rows:
        non_empty = [c for c in cells if c]
        if not non_empty:
            continue

        # Check for new question header
        m_hdr = header_re.match(non_empty[0])
        if m_hdr and len(non_empty) == 1:
            if current is not None:
                questions.append(current)
            current = {
                'id': int(m_hdr.group(1)),
                'prompt': '',
                'selectionType': None,
                'expectedOptionCount': None,
                'options': [],
            }
            continue

        if current is None:
            continue

        # Check for selection instruction row
        if len(non_empty) == 1:
            m_sel = select_re.match(non_empty[0])
            if m_sel:
                current['selectionType'] = (
                    'single' if m_sel.group(1).lower() == 'один' else 'multiple'
                )
                current['expectedOptionCount'] = int(m_sel.group(2))
                continue

        # Check for option row: first cell is "1)", "2)", ...
        m_opt = opt_re.match(cells[0]) if cells else None
        if m_opt:
            idx = int(m_opt.group(1))
            # Text is in the last non-empty cell after the number
            rest = [c for c in cells[1:] if c]
            opt_text = ' '.join(rest).strip()
            current['options'].append({'index': idx, 'text': opt_text})
            continue

        # Continuation row (either prompt continuation before options, or last option continuation across page break)
        joined = ' '.join(non_empty).strip()
        if current['selectionType'] is None:
            if current['prompt']:
                current['prompt'] += '\n' + joined
            else:
                current['prompt'] = joined
        elif current['options']:
            # Continuation of the previous option text split across page break
            current['options'][-1]['text'] = (
                current['options'][-1]['text'] + ' ' + joined
            ).strip()
        else:
            # Prompt continuation before options
            if current['prompt']:
                current['prompt'] += '\n' + joined
            else:
                current['prompt'] = joined

    if current is not None:
        questions.append(current)

    # Validate
    assert len(questions) == 355, f'Expected 355 FPA questions, got {len(questions)}'
    ids = [q['id'] for q in questions]
    assert ids == list(range(1, 356)), f'FPA IDs not 1..355: missing={set(range(1,356))-set(ids)}'

    warnings = []
    for q in questions:
        assert q['prompt'], f"Q{q['id']} empty prompt"
        assert q['selectionType'] in ('single', 'multiple'), f"Q{q['id']} missing selectionType"
        assert len(q['options']) >= 2, f"Q{q['id']} too few options: {len(q['options'])}"
        if q['expectedOptionCount'] != len(q['options']):
            # Note: e.g. Q164 in official FPA doc says "Выберите несколько из 4 вариантов ответа:" but has 6 options!
            warnings.append(
                f"Q{q['id']}: doc says {q['expectedOptionCount']} options, parsed {len(q['options'])}"
            )
        opt_indices = [o['index'] for o in q['options']]
        assert opt_indices == list(range(1, len(q['options']) + 1)), (
            f"Q{q['id']} option indices mismatch: {opt_indices}"
        )
        for o in q['options']:
            assert o['text'], f"Q{q['id']} option {o['index']} empty"

    out_path = OUT_DIR / 'fpa-raw.json'
    out_path.write_text(json.dumps(questions, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'FPA parsed OK: {len(questions)} questions -> {out_path}')
    if warnings:
        print('FPA official-doc wording notes:')
        for w in warnings:
            print('  -', w)


def parse_apmo():
    with zipfile.ZipFile(APMO_DOCX) as z:
        root = ET.fromstring(z.read('word/document.xml'))

    body = root.find('w:body', NS)
    paras = []
    for p in body.findall('./w:p', NS):
        txt = re.sub(r'[ \t]+', ' ', ''.join(p.itertext()).replace('\u00a0', ' ')).strip()
        if txt:
            paras.append(txt)

    ticket_re = re.compile(r'^Билет\s+(\d+)$', re.IGNORECASE)
    q_re = re.compile(r'^(\d+)\.\s*(.+)$')

    tickets = []
    current_ticket = None
    current_q = None

    for line in paras:
        m_t = ticket_re.match(line)
        if m_t:
            if current_q is not None:
                tickets.append(current_q)
                current_q = None
            current_ticket = int(m_t.group(1))
            continue

        if current_ticket is None:
            continue

        m_q = q_re.match(line)
        if m_q:
            q_num = int(m_q.group(1))
            if 1 <= q_num <= 4:
                if current_q is not None:
                    tickets.append(current_q)
                current_q = {
                    'id': f'b{current_ticket:02d}-q{q_num}',
                    'ticketNumber': current_ticket,
                    'questionNumber': q_num,
                    'title': m_q.group(2).strip(),
                }
                continue

        if current_q is not None:
            current_q['title'] = (current_q['title'] + ' ' + line).strip()

    if current_q is not None:
        tickets.append(current_q)

    assert len(tickets) == 168, f'Expected 168 APMO questions (42x4), got {len(tickets)}'
    by_ticket = {}
    for item in tickets:
        by_ticket.setdefault(item['ticketNumber'], []).append(item['questionNumber'])
    assert sorted(by_ticket.keys()) == list(range(1, 43)), 'Tickets not 1..42'
    for t_num, q_nums in by_ticket.items():
        assert q_nums == [1, 2, 3, 4], f'Ticket {t_num} has questions {q_nums}'

    out_path = OUT_DIR / 'tickets-raw.json'
    out_path.write_text(json.dumps(tickets, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'APMO parsed OK: {len(tickets)} questions across 42 tickets -> {out_path}')


if __name__ == '__main__':
    parse_fpa()
    parse_apmo()
