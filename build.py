"""4P3X AI™ · Kyzel Kreates™ · Reproducible offline builder. SPDX-License-Identifier: MIT"""
import argparse
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJECT = "IntentCore"
NAMES = ["IntentBench", "IntentCore", "Bridge"]
VERSION = "0.7.0"
MODULES = {
    "IntentBench": ["field", "bench-ui", "field-ui"],
    "IntentCore": ["core-ui"],
    "Bridge": ["local-model", "bridge-ui", "trial"],
}


def read(path):
    return path.read_text(encoding="utf-8")


def build(suite=False, artwork=None):
    projects = NAMES if suite else [PROJECT]
    title = "IntentSuite" if suite else PROJECT
    start = 2 if suite else NAMES.index(PROJECT)
    modules = ["contract", "core", "language", "checks", "ui", "community"]
    scripts = [read(ROOT / (name + ".js")) for name in modules]
    for project in projects:
        folder = ROOT if project == PROJECT else ROOT.parent / ("4P3X-" + project)
        if ('VERSION = "' + VERSION + '"') not in read(folder / "build.py"):
            raise ValueError("Use matching releases of all three projects.")
        for name in modules:
            if read(folder / (name + ".js")) != read(ROOT / (name + ".js")):
                raise ValueError("Use matching releases of all three projects.")
        scripts.extend(read(folder / (m + ".js")) for m in MODULES[project])

    if "IntentBench" in projects:
        bank = ROOT.parent / "4P3X-IntentBench" if PROJECT != "IntentBench" else ROOT
        scripts.insert(1, read(bank / "bench.js"))
    script = f'const STAGE=7, VERSION="{VERSION}";\n'
    script += "\n;\n".join(scripts) + "\nshowProject(START);"
    if "</script" in script.lower():
        raise ValueError("Unexpected HTML terminator in script.")
    graphic = artwork if artwork else ROOT / "community.svg"
    mime = "image/webp" if artwork else "image/svg+xml"
    icon = base64.b64encode(graphic.read_bytes()).decode("ascii")
    values = {
        "TITLE": title, "CSS": read(ROOT / "style.css"), "VERSION": VERSION,
        "LOGO": f"data:{mime};base64,{icon}", "START": str(start),
        "SINGLE": str(not suite).lower(), "SCRIPTS": script,
        "NAV": "" if suite else "hidden", "LICENSE": read(ROOT / "LICENSE"),
    }
    html = read(ROOT / "shell.html")
    for key, value in values.items():
        html = html.replace("{{" + key + "}}", value)
    output = ROOT / "dist" / (title + ".html")
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(html.encode("utf-8"))
    print(output.name)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--suite", action="store_true", help="Use matching sibling projects")
    cli.add_argument("--artwork", type=Path, help="Optional locally owned WebP icon")
    args = cli.parse_args()
    build(args.suite, args.artwork)
