import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPA_RAW = json.loads((ROOT / 'scripts' / 'raw' / 'fpa-raw.json').read_text(encoding='utf-8'))
TICKETS_RAW = json.loads((ROOT / 'scripts' / 'raw' / 'tickets-raw.json').read_text(encoding='utf-8'))

fpa_dir = ROOT / 'scripts' / 'fpa-batches'
fpa_dir.mkdir(parents=True, exist_ok=True)
# Split 355 into 10 batches: 36x5 + 35x5 = 355
idx = 0
for b in range(1, 11):
    size = 36 if b <= 5 else 35
    chunk = FPA_RAW[idx : idx + size]
    idx += size
    (fpa_dir / f'raw-{b:02d}.json').write_text(
        json.dumps(chunk, ensure_ascii=False, indent=2), encoding='utf-8'
    )
print(f'Split FPA into 10 raw batches (total {idx})')

t_dir = ROOT / 'scripts' / 'ticket-batches'
t_dir.mkdir(parents=True, exist_ok=True)
ranges = [(1, 7), (8, 14), (15, 21), (22, 28), (29, 35), (36, 42)]
total_t = 0
for s, e in ranges:
    chunk = [q for q in TICKETS_RAW if s <= q['ticketNumber'] <= e]
    total_t += len(chunk)
    (t_dir / f'raw-{s:02d}-{e:02d}.json').write_text(
        json.dumps(chunk, ensure_ascii=False, indent=2), encoding='utf-8'
    )
print(f'Split APMO into 6 raw batches (total {total_t})')
