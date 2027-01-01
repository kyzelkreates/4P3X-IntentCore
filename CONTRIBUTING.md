# 4P3X IntentCore™ · Contributing

Run `bash test.sh` and make a minimal example using fictional content. For an interface change, test narrow displays, large text, keyboard access and offline behaviour. Keep human observations separate from scripted outcomes.

Keep changes focused. Document any new dependency, origin and licence. Include a regression check for a fix. Never commit signing material, local exports or private transcripts. Use the issue form only for ordinary defects. See [Security](SECURITY.md) for confidential reports.

Contribute only work you have permission to submit under the project's MIT licence. Treat testers respectfully. Participation is voluntary.

Before committing, stage the intended files, run `python3 review.py` and inspect `git diff --cached`. The local scanner flags common credentials, binary payloads and unreviewed formats. It cannot determine ownership.

## Before each release

Run bash test.sh and python3 review.py on the staged snapshot. Review every tracked path, fixture, commit and generated attachment. Confirm permission to contribute under MIT. Record the exact reviewed revision before release. Exclude private assets, access keys, personal reports and external policy dependencies.
