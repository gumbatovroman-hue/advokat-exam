import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = {q['id']: q for q in json.loads((ROOT / 'scripts' / 'raw' / 'tickets-raw.json').read_text(encoding='utf-8'))}
TICKETS_DIR = ROOT / 'src' / 'data' / 'tickets'
CHUNKS = [
    'tickets-01-07.json',
    'tickets-08-14.json',
    'tickets-15-21.json',
    'tickets-22-28.json',
    'tickets-29-35.json',
    'tickets-36-42.json',
]

index = []
for fname in CHUNKS:
    p = TICKETS_DIR / fname
    items = json.loads(p.read_text(encoding='utf-8'))
    # Enforce verbatim titles from raw DOCX
    for item in items:
        raw_q = RAW[item['id']]
        item['ticketNumber'] = raw_q['ticketNumber']
        item['questionNumber'] = raw_q['questionNumber']
        item['title'] = raw_q['title']
        for idx_m, mq in enumerate(item['miniQuiz'], start=1):
            mq['id'] = f"{item['id']}-m{idx_m}"
            mq['oralId'] = item['id']
            mq['ticketNumber'] = raw_q['ticketNumber']
            mq['questionNumber'] = raw_q['questionNumber']
            mq['branchId'] = item['branchId']
        index.append({
            'id': item['id'],
            'ticketNumber': item['ticketNumber'],
            'questionNumber': item['questionNumber'],
            'branchId': item['branchId'],
            'title': item['title'],
            'chunk': fname.replace('.json', ''),
        })
    p.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding='utf-8')

index.sort(key=lambda x: (x['ticketNumber'], x['questionNumber']))
out = TICKETS_DIR / 'index.json'
out.write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'Built index with {len(index)} entries -> {out}')
