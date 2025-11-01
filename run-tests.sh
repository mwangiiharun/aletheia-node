#!/bin/bash
cd "$(dirname "$0")"
npm test 2>&1 | tee test-output.log
echo ""
echo "=== Test Summary ==="
grep -E "(Test Suites:|Tests:|PASS|FAIL)" test-output.log | tail -5

