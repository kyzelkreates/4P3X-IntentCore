# 4P3X AI™ · Three ways to catch a change of meaning

Choose one five-minute exercise. Open the project’s README, build locally with Python 3.9+ using `python3 build.py`, then open the HTML inside dist. No API key needed.

1. [4P3X Bridge™](https://github.com/kyzelkreates/4P3X-Bridge) — Turn “Please cancel the booking” into “Please approve the booking”. Check the warning, then edit a reviewed draft. Does sharing lock again? Stop before sending. [Report](https://github.com/kyzelkreates/4P3X-Bridge/issues/1)
2. [4P3X IntentCore™](https://github.com/kyzelkreates/4P3X-IntentCore) — Swap Alex and Sam in “Alex owes Sam £20”. Which direction is flagged? Does a changed cost retire earlier worksheet permission? [Report](https://github.com/kyzelkreates/4P3X-IntentCore/issues/1)
3. [4P3X IntentBench™](https://github.com/kyzelkreates/4P3X-IntentBench) — Run all 12,000 cases with the reference and then hold everything. Try a third control and explain one discrepancy. [Report](https://github.com/kyzelkreates/4P3X-IntentBench/issues/1)

## Developer round
Run from 4P3X IntentBench™ with Node 18 or later in a clean checkout. Use fresh output filenames.

```sh
node adapter.js challenge 10 1 > challenge.json
node adapter.js answer challenge.json core > answers.json
node adapter.js compare challenge.json answers.json
node adapter.js answer challenge.json hold > hold.json
node adapter.js compare challenge.json hold.json
```

The ten-card reference matched 10/10. Hold matched 0/10. To test your own offline logic, generate answers using manual mode, replace the blank fields with your predictions and score the completed file. Keep every ID. Never use live actions. Report the version, selected cases, platform, decisions, failed count and one reproducible example. Distinguish a custom adapter from the reference. These synthetic results measure agreement with this deck only.

## Reply template
- Project and version
- Device family and browser or runtime
- Fictional steps or catalogue number
- Expected and observed result
- Passed, failed or unavailable
- One improvement

Please keep real messages, identifiers, exports, logs and screenshots private. Use SECURITY.md for sensitive concerns. Results are public comments. No account details or payment needed to run the tools.
