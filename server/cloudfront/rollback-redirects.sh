#!/bin/bash
# Turns off the old-page and non-www redirects by detaching the CloudFront Function.
# Touches nothing else. Usage: rollback-redirects.sh [--dry-run]
set -euo pipefail
export AWS_DEFAULT_REGION=us-east-1 AWS_PAGER=""
ID=E1EJWW5V99WYY4
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
aws cloudfront get-distribution-config --id "$ID" > "$TMP/in.json"
python3 -I - "$TMP" <<'P'
import json, sys
d = json.load(open(sys.argv[1] + '/in.json')); b = d['DistributionConfig']['DefaultCacheBehavior']
print('Attached now:', [i['FunctionARN'] for i in b['FunctionAssociations'].get('Items', [])] or 'nothing')
b['FunctionAssociations'] = {'Quantity': 0}
json.dump(d['DistributionConfig'], open(sys.argv[1] + '/out.json', 'w')); open(sys.argv[1] + '/etag', 'w').write(d['ETag'])
P
if [ "${1:-}" = "--dry-run" ]; then echo "Dry run: nothing changed."; exit 0; fi
aws cloudfront update-distribution --id "$ID" --if-match "$(cat "$TMP/etag")" --distribution-config "file://$TMP/out.json" --query 'Distribution.Status' --output text
aws cloudfront wait distribution-deployed --id "$ID"
echo "Redirects are off. Browsers may remember one for up to an hour."
