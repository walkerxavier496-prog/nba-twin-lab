#!/usr/bin/env bash
# Use the existing V9 builder and tests; do not replace the shared snapshot
# until the new generation and its audit report have both passed validation.
set -euo pipefail
dir="$1"
mkdir -p "$dir"
export PYTHONDONTWRITEBYTECODE=1
python -m pip install --disable-pip-version-check -r requirements.txt -r requirements-test.txt
python -m pytest -q tests/test_v9_players.py tests/test_v7_intelligence.py
timeout 180s python build_v7_intelligence.py --output "$dir/v7-intelligence.json" \
  --current-output "$dir/v7-current.json" --player-report-output "$dir/v9-player-report.json" \
  --rotation-history-output "$dir/rotation-history.json"
python - "$dir" <<'PY'
import json
from pathlib import Path
import sys
from datetime import datetime, timezone
folder = Path(sys.argv[1])
d = json.loads((folder / 'v7-current.json').read_text())
r = json.loads((folder / 'v9-player-report.json').read_text())
assert d['strict_no_future_data'] and r['strict_no_future_data']
assert len(d['teams']) == 30
assert all(p.get('stats_if_play') and p.get('availability') == 'inferred'
           for t in d['teams'] for p in t['rotation'])
assert all(r['by_season'][str(s)]['stats']['points']['count'] > 1000
           for s in range(2022, 2027))
built = datetime.fromisoformat(d['built_at_utc'].replace('Z', '+00:00'))
assert d['built_at_utc'] == r['built_at_utc']
assert 0 <= (datetime.now(timezone.utc) - built).total_seconds() < 600
PY
# Every runner gets a unique report directory. Never replace a report.
mkdir -p "$NBA_REVIEW_OUTPUT_DIR"
test ! -e "$NBA_REVIEW_OUTPUT_DIR/v9-player-report.json"
cp "$dir/v9-player-report.json" "$NBA_REVIEW_OUTPUT_DIR/v9-player-report.json"
cp "$dir/v7-current.json" data/v7-current.json
