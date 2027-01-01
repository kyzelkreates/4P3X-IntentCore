# 4P3X IntentCore™

**4P3X AI™ · Kyzel Kreates™ · Community Independence Edition v0.7.0**

Review the conditions, costs and permissions behind a plan.

This is an offline-first beta with an HTML app and Android wrapper. It has no analytics service, paid API dependency or bundled remote model. Use fictional data for your first run.

## Community boundary

This edition uses invented examples. Its worksheet records observations only. No result grants real permission. See [how the simulator and tests work](COMMUNITY.md).

## Run locally

Use Python 3.9 or later. No installation of JavaScript packages is required.

```sh
python3 build.py
```

Open `dist/IntentCore.html` in a modern browser. For checks with Node.js 18 or later and Bash, run `bash test.sh`. Optional UI tests require a local installation of Python Playwright and Chromium. Run `python3 QA_community.py /path/to/chromium` from this directory.

Open **Check who does what**. Compare “Alex pays Sam £20” with “Sam pays Alex £20”. Look for a change of payer. Next, inspect the Friday visit sample. Align the plan with its requirements, simulate fulfilment and name two different fictional origins before granting in rehearsal. Raise the cost, then put it back. Confirm that the first grant stays withdrawn.

## How a decision works

`core.js` inspects the structured state and lists unresolved checks. `language.js` searches for wording cues separately. It cannot infer consent or verify a translation. All action effects are simulated. Exercise imports reset grants and freshness. Local storage can keep opaque withdrawal IDs and revision numbers. Deleting app data can erase that history. Never use this simulator to authorise payments or bookings.

## Help test the app

Expand **Community testing**. Choose a task and try it before setting its result. **Run three logic checks** leaves manual results unchanged. **Preview feedback** shows the complete report before optional local export. Nothing uploads automatically. Review [privacy](PRIVACY.md) and [contribution guidance](CONTRIBUTING.md) before reporting.

## Android

Read [Android build and testing](android/README.md). Use Android 8+ with a current System WebView. Real-device compatibility is under evaluation.

## Combined edition

The three apps share a local worksheet simulator. Only 4P3X IntentBench™ supplies the synthetic generator and scoring implementation. Each checkout builds independently. To build the combined HTML put 4P3X-IntentBench, 4P3X-IntentCore and 4P3X-Bridge beside each other at v0.7.0 and run `python3 build.py --suite` in 4P3X-Bridge. The builder rejects mismatched shared code. Individual apps omit cross-project transfers.

## Kyzel Kreates™ · 4P3X AI™

- [Kyzel Kreates™ studio](https://kyzelkreates.co.uk)
- [4P3X AI™ research](https://4p3x.uk)
- [4P3X Verse™ games](https://4p3xverse.co.uk)
- [4P3X SafeSpark™](https://4p3xsafespark.co.uk)

Call Kyzel on [+44 7513 621668](tel:+447513621668) for project enquiries.

## Licence

[MIT](LICENSE) covers the files here, including the community icon. See [branding](BRANDING.md) for information about names and separate artwork. [Security](SECURITY.md) · [Changes](CHANGELOG.md) · [Roadmap](ROADMAP.md).
