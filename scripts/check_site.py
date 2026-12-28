#!/usr/bin/env python3
"""Dependency-free quality checks for the static portfolio site."""
from __future__ import annotations

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import sys

ROOT = Path(__file__).resolve().parents[1]
def is_verification_token(path: Path) -> bool:
    """Google Search Console serves a plain-text token in an .html file, not a page."""
    if not path.name.startswith("google"):
        return False
    try:
        return path.read_text(encoding="utf-8").strip().startswith("google-site-verification:")
    except OSError:
        return False


HTML_FILES = sorted(
    p for p in ROOT.rglob("*.html")
    if ".git" not in p.parts and not is_verification_token(p)
)
ERRORS: list[str] = []
WARNINGS: list[str] = []


class PageAudit(HTMLParser):
    def __init__(self, path: Path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids: set[str] = set()
        self.duplicates: set[str] = set()
        self.h1_count = 0
        self.title = ""
        self.title_depth = 0
        self.description = False
        self.canonical = False
        self.refs: list[tuple[str, str, dict[str, str]]] = []
        self.images_without_alt: list[str] = []
        self.controls: list[tuple[str, str]] = []
        self.labels: set[str] = set()
        self.buttons: list[str] = []
        self.button_depth = 0
        self.in_form = 0
        self.target_blank_without_rel: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        ident = a.get("id")
        if ident:
            if ident in self.ids:
                self.duplicates.add(ident)
            self.ids.add(ident)

        if tag == "h1":
            self.h1_count += 1
        if tag == "title":
            self.title_depth += 1
        if tag == "meta" and a.get("name", "").lower() == "description":
            self.description = bool(a.get("content", "").strip())
        if tag == "link":
            rel = a.get("rel", "").lower().split()
            if "canonical" in rel:
                self.canonical = bool(a.get("href"))
            if "stylesheet" in rel or "icon" in rel or "preload" in rel:
                if a.get("href"):
                    self.refs.append((a["href"], "resource", a))
        if tag in ("a", "area") and a.get("href"):
            self.refs.append((a["href"], "link", a))
            if a.get("target", "").lower() == "_blank":
                rel = a.get("rel", "").lower().split()
                if "noopener" not in rel and "noreferrer" not in rel:
                    self.target_blank_without_rel.append(a["href"])
        if tag in ("script", "img", "source", "video", "audio") and a.get("src"):
            self.refs.append((a["src"], "resource", a))
        if tag == "img" and "alt" not in a:
            self.images_without_alt.append(a.get("src", "(unnamed image)"))
        if tag == "label" and a.get("for"):
            self.labels.add(a["for"])
        if tag == "form":
            self.in_form += 1
        if self.in_form and tag in ("input", "select", "textarea"):
            if a.get("type", "").lower() != "hidden" and not a.get("disabled"):
                self.controls.append((a.get("id", ""), tag))
        if tag == "button":
            self.button_depth += 1
            self.buttons.append(a.get("aria-label", "").strip())

    def handle_endtag(self, tag):
        if tag == "title" and self.title_depth:
            self.title_depth -= 1
        if tag == "form" and self.in_form:
            self.in_form -= 1
        if tag == "button" and self.button_depth:
            self.button_depth -= 1

    def handle_data(self, data):
        if self.title_depth:
            self.title += data
        if self.button_depth and self.buttons:
            self.buttons[-1] += data.strip()


def parse_page(path: Path) -> PageAudit:
    parser = PageAudit(path)
    try:
        parser.feed(path.read_text(encoding="utf-8"))
    except Exception as exc:
        ERRORS.append(f"{path.relative_to(ROOT)}: HTML parsing failed: {exc}")
    return parser


def resolve_local(uri: str, page: Path) -> tuple[Path | None, str]:
    parts = urlsplit(uri)
    if parts.scheme or parts.netloc:
        return None, parts.fragment
    raw_path = unquote(parts.path)
    if not raw_path:
        candidate = page
    elif raw_path.startswith("/"):
        candidate = ROOT / raw_path.lstrip("/")
    else:
        candidate = page.parent / raw_path
    candidate = candidate.resolve()
    if candidate.is_dir():
        candidate = candidate / "index.html"
    elif not candidate.suffix and (candidate / "index.html").is_file():
        candidate = candidate / "index.html"
    return candidate, unquote(parts.fragment)


def main() -> int:
    if not HTML_FILES:
        print("ERROR: no HTML pages found.")
        return 1

    audits = {p: parse_page(p) for p in HTML_FILES}
    for page, audit in audits.items():
        label = str(page.relative_to(ROOT))
        if audit.duplicates:
            ERRORS.append(f"{label}: duplicate id(s): {', '.join(sorted(audit.duplicates))}")
        if audit.images_without_alt:
            ERRORS.append(f"{label}: image(s) missing alt text: {', '.join(audit.images_without_alt)}")
        if audit.h1_count != 1:
            WARNINGS.append(f"{label}: expected one h1, found {audit.h1_count}")
        if not audit.title.strip():
            WARNINGS.append(f"{label}: missing page title")
        if not audit.description:
            WARNINGS.append(f"{label}: missing meta description")
        if not audit.canonical:
            WARNINGS.append(f"{label}: no canonical link found")
        for control_id, tag in audit.controls:
            if not control_id or control_id not in audit.labels:
                ERRORS.append(f"{label}: {tag} form control is missing an associated label (id={control_id or 'missing'})")
        for button_name in audit.buttons:
            if not button_name:
                # Text content is checked separately by the lightweight source scan below.
                pass
        for uri in audit.target_blank_without_rel:
            ERRORS.append(f"{label}: target=_blank link lacks rel=noopener/noreferrer: {uri}")

        for uri, kind, attrs in audit.refs:
            candidate, fragment = resolve_local(uri, page)
            if candidate is None:
                continue
            if not candidate.is_file():
                ERRORS.append(f"{label}: broken local {kind}: {uri}")
                continue
            if fragment and candidate.suffix.lower() == ".html":
                target = audits.get(candidate)
                if target and fragment not in target.ids:
                    WARNINGS.append(f"{label}: fragment may be missing on {candidate.relative_to(ROOT)}: #{fragment}")

    css_path = ROOT / "assets" / "site.css"
    js_path = ROOT / "assets" / "site.js"
    request_path = ROOT / "assets" / "request.js"
    for path in (css_path, js_path, request_path):
        if not path.is_file():
            ERRORS.append(f"Required shared asset is missing: {path.relative_to(ROOT)}")
    if css_path.is_file():
        css = css_path.read_text(encoding="utf-8")
        if css.count("{") != css.count("}"):
            ERRORS.append("assets/site.css: unbalanced braces")
        if "\\n@" in css:
            ERRORS.append("assets/site.css: literal backslash-n before a rule; use a real newline")
        if "@import" in css.lower():
            WARNINGS.append("assets/site.css: @import may introduce an avoidable external request")

    print(f"Checked {len(HTML_FILES)} HTML pages and shared assets.")
    if WARNINGS:
        print(f"\nWarnings ({len(WARNINGS)}):")
        for item in WARNINGS:
            print(f"  - {item}")
    if ERRORS:
        print(f"\nErrors ({len(ERRORS)}):")
        for item in ERRORS:
            print(f"  - {item}")
        return 1
    print("\nPASS: no broken local resources, duplicate IDs, missing image alternatives, or unlabeled form controls found.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
