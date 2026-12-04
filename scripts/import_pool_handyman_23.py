#!/usr/bin/env python3
"""Import a verified 23-photo package into Pool Cage and Handyman galleries."""
import hashlib
import html
import json
import re
import sys
import zipfile
from collections import Counter
from pathlib import Path

ARCHIVE = Path("forrest-pool-handyman-23.zip")
if not ARCHIVE.exists():
    print("Photo ZIP not present; no import needed.")
    sys.exit(0)

with zipfile.ZipFile(ARCHIVE) as uploaded:
    manifest = json.loads(uploaded.read("manifest.json").decode("utf-8"))
    photos = manifest["photos"]
    categories = Counter(p["category"] for p in photos)
    if len(photos) != 23 or categories != {"pool-cages": 13, "handyman": 10}:
        raise ValueError("Package must contain exactly 13 pool cage and 10 handyman photos.")
    if len({p["path"] for p in photos}) != 23:
        raise ValueError("Duplicate photo path in package.")
    expected_names = {"manifest.json", *(p["path"] for p in photos)}
    if set(uploaded.namelist()) != expected_names:
        raise ValueError("Unexpected files in ZIP.")

    for photo in photos:
        path = photo["path"]
        category = photo["category"]
        prefix = f"gallery-photos/updates/{category}/dec-2026/"
        target = Path(path)
        if not path.startswith(prefix) or target.suffix != ".webp" or ".." in target.parts:
            raise ValueError(f"Unsafe image path: {path}")
        data = uploaded.read(path)
        if not (1000 < len(data) < 9_000_000 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"):
            raise ValueError(f"Invalid image: {path}")
        if hashlib.sha256(data).hexdigest() != photo["sha256"]:
            raise ValueError(f"Checksum mismatch: {path}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

def photo_markup(category):
    out = []
    for photo in photos:
        if photo["category"] != category:
            continue
        alt = html.escape(photo["alt"], quote=True)
        src = html.escape(photo["path"], quote=True)
        out.append(
            f'<button aria-label="Enlarge {alt}" class="photo" data-alt="{alt}" '
            f'data-large="{src}" type="button"><img alt="{alt}" decoding="async" '
            f'loading="lazy" src="{src}"/><span>{alt}</span></button>'
        )
    return "\n".join(out)

def add_to_section(source, section_id, markup, marker):
    match = re.search(r'<section\b[^>]*\bid="' + re.escape(section_id) + r'"[^>]*>', source)
    if not match:
        raise ValueError(f"Missing section {section_id}")
    end = source.index("</section>", match.end())
    before = source[:match.start()]
    segment = source[match.start():end]
    after = source[end:]
    start_marker = f"<!-- BEGIN {marker} -->"
    end_marker = f"<!-- END {marker} -->"
    block = "\n" + start_marker + "\n" + markup + "\n" + end_marker + "\n"
    if start_marker in segment:
        pattern = re.compile(re.escape(start_marker) + r".*?" + re.escape(end_marker), re.S)
        if len(pattern.findall(segment)) != 1:
            raise ValueError(f"Corrupted import block {marker}")
        segment = pattern.sub(lambda _: block.strip(), segment)
    else:
        grid = re.search(r'<div class="photo-grid(?: gallery-category-grid)?"[^>]*>', segment)
        if not grid:
            raise ValueError(f"Section {section_id} has no photo grid")
        segment = segment[:grid.end()] + block + segment[grid.end():]
    return before + segment + after

gallery_path = Path("gallery.html")
gallery = gallery_path.read_text(encoding="utf-8")
if 'id="handyman"' not in gallery:
    anchor = '<section class="section gallery-section" id="carpentry">'
    if gallery.count(anchor) != 1:
        raise ValueError("Could not safely locate gallery Handyman insertion point.")
    new_section = (
        '<section class="section gallery-section" id="handyman"><div class="container">'
        '<div class="section-header"><p class="eyebrow">HANDYMAN PROJECTS</p>'
        '<h2>Handyman &amp; Home Improvements</h2><p>Cabinet installations, '
        'doors, accent walls, backsplash tile and other practical home updates.</p></div>'
        '<div class="photo-grid gallery-category-grid"></div></div></section>'
    )
    gallery = gallery.replace(anchor, new_section + anchor, 1)
if '<a href="#handyman">' not in gallery:
    anchor = '<a href="#carpentry">'
    if gallery.count(anchor) != 1:
        raise ValueError("Could not add Handyman gallery navigation.")
    gallery = gallery.replace(
        anchor,
        '<a href="#handyman">Handyman &amp; Home Improvements ↘</a>' + anchor,
        1
    )
gallery = add_to_section(gallery, "pool-cages", photo_markup("pool-cages"), "DEC 2026 POOL CAGE PHOTOS")
gallery = add_to_section(gallery, "handyman", photo_markup("handyman"), "DEC 2026 HANDYMAN PHOTOS")
gallery_path.write_text(gallery, encoding="utf-8")

pool_path = Path("pool-cages.html")
pool = pool_path.read_text(encoding="utf-8")
# This service page has one photo grid; use a section ID so its insertion is unambiguous.
if 'id="pool-photos-dec-2026"' not in pool:
    anchor = '<div class="photo-grid">'
    if pool.count(anchor) != 1:
        raise ValueError("Could not identify Pool Cage service photo grid.")
    pool = pool.replace(anchor, '<div class="photo-grid" id="pool-photos-dec-2026">', 1)
# Insert within the existing photo grid instead of the service section.
marker_a = "<!-- BEGIN DEC 2026 POOL CAGE SERVICE PHOTOS -->"
marker_b = "<!-- END DEC 2026 POOL CAGE SERVICE PHOTOS -->"
block = "\n" + marker_a + "\n" + photo_markup("pool-cages") + "\n" + marker_b + "\n"
if marker_a in pool:
    pool = re.sub(
        re.escape(marker_a) + r".*?" + re.escape(marker_b),
        lambda _: block.strip(), pool, count=1, flags=re.S
    )
else:
    anchor = '<div class="photo-grid" id="pool-photos-dec-2026">'
    if pool.count(anchor) != 1:
        raise ValueError("Could not place Pool Cage service photos.")
    pool = pool.replace(anchor, anchor + block, 1)
pool_path.write_text(pool, encoding="utf-8")

handyman_path = Path("handyman.html")
handyman = handyman_path.read_text(encoding="utf-8")
if 'id="handyman-project-photos"' not in handyman:
    anchor = '<p class="eyebrow">QUESTIONS WE HEAR</p>'
    question_position = handyman.find(anchor)
    if question_position < 0:
        raise ValueError("Could not locate Handyman page project gallery position.")
    section_position = handyman.rfind('<section class="section"', 0, question_position)
    if section_position < 0:
        raise ValueError("Could not locate Handyman page FAQ section.")
    new_section = (
        '<section class="section" id="handyman-project-photos"><div class="container">'
        '<div class="section-header"><p class="eyebrow">RECENT HANDYMAN PROJECTS</p>'
        '<h2>Real home improvements and finish work.</h2>'
        '<p>Custom cabinets, doors, shiplap walls, kitchen tile and completed rooms.</p>'
        '</div><div class="photo-grid"></div></div></section>'
    )
    handyman = handyman[:section_position] + new_section + handyman[section_position:]
handyman = add_to_section(
    handyman, "handyman-project-photos", photo_markup("handyman"),
    "DEC 2026 HANDYMAN SERVICE PHOTOS"
)
handyman_path.write_text(handyman, encoding="utf-8")

assert gallery.count("<!-- BEGIN DEC 2026 POOL CAGE PHOTOS -->") == 1
assert gallery.count("<!-- BEGIN DEC 2026 HANDYMAN PHOTOS -->") == 1
assert handyman.count("<!-- BEGIN DEC 2026 HANDYMAN SERVICE PHOTOS -->") == 1
assert pool.count("<!-- BEGIN DEC 2026 POOL CAGE SERVICE PHOTOS -->") == 1

ARCHIVE.unlink()
print("Imported all 23 photos: 13 in Pool Cage gallery/page, 10 in Handyman gallery/page.")
