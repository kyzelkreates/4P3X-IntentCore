"""Audit the staged Git snapshot. Run from the repository root."""
from pathlib import Path
import re
import subprocess
import sys

def git(*args):
    return subprocess.check_output(["git", *args])

def audit():
    paths = git("ls-files", "-z").decode().strip("\0").split("\0")
    findings = []
    allowed = {".md", ".sh", ".py", ".js", ".css", ".java", ".xml", ".svg", ".yml"}
    rules = [
        rb"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----",
        rb"(?:gh[pours]_|github_pat_|sk-[a-z]+-)[a-zA-Z0-9_-]{16,}",
        rb"(?:/[h]ome/[^/]+/|/[m]nt/data/|/[w]orkspace/scratch/|[A-Za-z]:\\Users\\)",
        rb"(?:drive|docs)\.google\.com/",
        rb"data:image/[a-z]+;base64,[a-zA-Z0-9+/]{96,}",
        rb"[a-z0-9._+-]+@(?!example\.(?:org|invalid|com)\b)[a-z0-9.-]+\.[a-z]{2,}",
    ]
    for name in paths:
        p = Path(name)
        if p.suffix not in allowed and name not in {"LICENSE", ".gitattributes", ".gitignore", "shell.html"}:
            findings.append((name, "unreviewed file type"))
        if p.is_symlink() or any(part in {"dist", ".private", "exports", "reports", "build"} for part in p.parts):
            findings.append((name, "local or linked file"))
        data = git("show", ":" + name)
        if b"\0" in data or any(re.search(pattern, data, re.I) for pattern in rules):
            findings.append((name, "review sensitive content or binary"))
    for name, reason in findings:
        print(reason, name)
    if findings:
        sys.exit(1)
    print("Staged source check passed for", len(paths), "files. Manual diff review still required.")

if __name__ == "__main__":
    audit()
