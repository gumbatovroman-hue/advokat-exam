import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = {q['id']: q for q in json.loads((ROOT / 'scripts' / 'raw' / 'fpa-raw.json').read_text(encoding='utf-8'))}
BATCH_DIR = ROOT / 'scripts' / 'fpa-batches'

merged = []
for b in range(1, 11):
    p = BATCH_DIR / f'answered-{b:02d}.json'
    if not p.exists():
        raise FileNotFoundError(f'Missing {p}')
    items = json.loads(p.read_text(encoding='utf-8'))
    for item in items:
        qid = item['id']
        raw_q = RAW[qid]
        record = {
            'id': qid,
            'topicId': item['topicId'],
            'prompt': raw_q['prompt'],
            'selectionType': raw_q['selectionType'],
            'options': raw_q['options'],
            'correctIndices': sorted(set(item['correctIndices'])),
            'normRef': item['normRef'].strip(),
            'explanation': item['explanation'].strip(),
        }
        if item.get('lawUpdateNote'):
            record['lawUpdateNote'] = item['lawUpdateNote'].strip()
        merged.append(record)

merged.sort(key=lambda x: x['id'])
out = ROOT / 'src' / 'data' / 'fpa-questions.json'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(merged, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'Merged {len(merged)} FPA questions -> {out}')
