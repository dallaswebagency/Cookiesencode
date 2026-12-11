#!/usr/bin/env python3
"""Cookies Encode static site builder.

Each page lives in src/pages/<path>.html and starts with a meta comment:

    <!--meta {"title": "...", "description": "...", "path": "pricing/", "nav": "pricing"} -->

The builder wraps the page in the shared <head>, logo sprite, header and
footer, fixes relative links with {{base}}, renders {{bitfield:seed:cols:rows}}
patterns, and writes <path>index.html at the repo root (GitHub Pages ready).

Run:  python3 build.py
"""
import json, random, re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
SITE = "https://cookiesencode.com/"  # PLACEHOLDER: confirm the live domain
NAV_KEYS = ["home", "services", "pricing", "hire", "agencies", "company", "contact"]

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <link rel="canonical" href="{url}">
  <meta name="theme-color" content="#10141F">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Cookies Encode">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:url" content="{url}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="{base}favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Jost:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{base}assets/css/main.css">
  <!-- GA4 / Google Tag Manager: paste the container snippet here when the ID is ready -->
  <script type="application/ld+json">{schema}</script>
</head>
<body>
"""

ORG = {
    "@type": "Organization",
    "@id": SITE + "#organization",
    "name": "Cookies Encode",
    "url": SITE,
    "slogan": "Growth, encoded.",
    "description": "Cookies Encode is a monthly AI and custom software team for businesses, startups and agencies.",
    "founder": {"@type": "Person", "name": "Nakul Chandra"},
    "areaServed": ["North America", "Europe", "Australia"],
}


def bitfield(seed, cols, rows):
    """Brand bitfield: sparse 4x4 bits on a 10px grid, brighter towards the right."""
    rnd = random.Random(int(seed))
    out = [f'<svg class="bitfield" viewBox="0 0 {cols*10} {rows*10}" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">']
    for r in range(rows):
        for c in range(cols):
            weight = (c / cols) ** 1.6
            if rnd.random() < 0.18 + 0.42 * weight:
                roll = rnd.random() * (0.55 + weight)
                tone = 0 if roll < .35 else 1 if roll < .6 else 2 if roll < .85 else 3 if roll < 1.05 else 4
                out.append(f'<rect class="bt{tone}" x="{c*10+3}" y="{r*10+3}" width="4" height="4"/>')
    out.append("</svg>")
    return "".join(out)


def build_page(src):
    raw = src.read_text()
    m = re.match(r"\s*<!--meta (.*?)-->\s*", raw, re.S)
    meta = json.loads(m.group(1))
    body = raw[m.end():]
    path = meta["path"]
    depth = path.count("/")
    base = "../" * depth if depth else "./"
    url = SITE + path

    graph = [ORG, {"@type": "WebSite", "@id": SITE + "#website", "url": SITE, "name": "Cookies Encode",
                   "publisher": {"@id": SITE + "#organization"}}]
    graph += meta.get("schema", [])
    schema = json.dumps({"@context": "https://schema.org", "@graph": graph}, indent=2)

    sprite = (SRC / "partials/sprite.svg").read_text()
    header = (SRC / "partials/header.html").read_text()
    footer = (SRC / "partials/footer.html").read_text()

    html = HEAD.format(title=meta["title"], description=meta["description"], url=url, base=base, schema=schema)
    html += sprite + header + '<main id="main">\n' + body + "</main>\n" + footer
    html += f'<script src="{base}assets/js/main.js" defer></script>\n</body>\n</html>\n'

    for key in NAV_KEYS:
        html = html.replace("{{nav:%s}}" % key, 'aria-current="page"' if meta.get("nav") == key else "")
    html = html.replace("{{base}}", base)
    html = re.sub(r"\{\{bitfield:(\d+):(\d+):(\d+)\}\}", lambda g: bitfield(*map(int, g.groups())), html)
    html = re.sub(r' +>', '>', html)

    out = ROOT / path / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    return out.relative_to(ROOT)


if __name__ == "__main__":
    for page in sorted((SRC / "pages").rglob("*.html")):
        print("built", build_page(page))
