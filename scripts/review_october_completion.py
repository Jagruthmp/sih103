"""Compare October Table 3 to the pinned April–August history."""
import csv
import hashlib
import json

from scripts.acquire_report_candidate import acquire
from scripts.extract_completion_evidence import ROOT, coverage, extract_report


def main():
    metadata = json.loads((ROOT / 'config/candidates/october-2026.json').read_text())
    directory = acquire(metadata)
    records, summary = extract_report(
        directory / 'source.pdf',
        {'report_month_iso': '2026-10', 'source_sha256': metadata['expected_sha256']},
        layout=([37, 38], 24, True),
    )
    history = ROOT / 'data/processed/monthly_history/april_august_2026_history.csv'
    manifest = json.loads((ROOT / 'docs/examples/dataset-manifest.json').read_text())
    if hashlib.sha256(history.read_bytes()).hexdigest() != manifest['outputs']['history_sha256']:
        raise ValueError('History hash mismatch')
    with history.open(encoding='utf-8-sig', newline='') as stream:
        snapshots = list(csv.DictReader(stream))
    summary['coverage'] = coverage(records, snapshots)
    for record in records:
        record['earlier_snapshot_months'] = [
            row['report_month_iso'] for row in snapshots
            if row['project_code'] == record['project_code']
            and row['report_month_iso'] < record['actual_completion_month']
        ]
    summary['training_approved'] = False
    output = directory / 'completion-review.json'
    output.write_text(json.dumps({'summary': summary, 'records': records}, indent=2), encoding='utf-8')
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    main()
