#!/usr/bin/env python3
"""Generate original, generic SVG silhouettes for the Shotcaller map.

Standard library only. Output is deterministic (idempotent) and written to
src/assets/generated/. All shapes are drawn from scratch; no Riot artwork.
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "generated"
NS = 'xmlns="http://www.w3.org/2000/svg"'


def icon(body: str, size: int = 64) -> str:
    return f'<svg {NS} viewBox="0 0 {size} {size}" fill="currentColor">{body}</svg>\n'


ASSETS = {
    "tower": icon(
        '<path d="M22 58V30h-4v-8h6v-6h4v6h4v-6h4v6h6v8h-4v28z"/>'
        '<rect x="28" y="36" width="8" height="12" rx="4" fill="#0e1424"/>'
    ),
    "nexus": icon(
        '<path d="M32 4l16 20-6 8 6 10-16 18-16-18 6-10-6-8z"/>'
        '<path d="M32 16l6 10-6 8-6-8z" fill="#0e1424" opacity="0.45"/>'
    ),
    "dragon": icon(
        '<path d="M4 40c8-2 12-8 14-16l6 6 4-10 4 10 6-6c2 8 6 14 14 16-6 2-10 6-12 12l-6-4-6 4c-2-6-6-10-12-12z"/>'
        '<path d="M26 22l-4-12 8 6 2-6 2 6 8-6-4 12z"/>'
        '<circle cx="28" cy="32" r="2" fill="#0e1424"/><circle cx="36" cy="32" r="2" fill="#0e1424"/>'
    ),
    "baron": icon(
        '<path d="M8 36c0-12 10-22 24-22s24 10 24 22c0 10-8 16-12 16l-4-8h-16l-4 8c-4 0-12-6-12-16z"/>'
        '<path d="M14 18l-8-10 14 4zM50 18l8-10-14 4z"/>'
        '<circle cx="24" cy="32" r="3" fill="#0e1424"/><circle cx="40" cy="32" r="3" fill="#0e1424"/>'
        '<path d="M24 42h16l-2 6h-3l-1-4-1 4h-4l-1-4-1 4h-3z" fill="#0e1424"/>'
    ),
    "minion": icon(
        '<circle cx="32" cy="18" r="9"/>'
        '<path d="M18 56V36c0-6 6-10 14-10s14 4 14 10v20z"/>'
        '<path d="M46 30l10-14 2 3-8 15z"/>'
    ),
    "ward": icon(
        '<path d="M32 12c14 0 24 12 28 20-4 8-14 20-28 20S8 40 4 32c4-8 14-20 28-20z"/>'
        '<circle cx="32" cy="32" r="10" fill="#0e1424"/><circle cx="32" cy="32" r="4"/>'
    ),
    "swords": icon(
        '<path d="M8 8l8-2 30 30-4 4zM56 8l-8-2-30 30 4 4z"/>'
        '<path d="M40 44l6-6 6 6-6 6zM12 44l6-6 6 6-6 6z"/>'
        '<path d="M44 46l10 10-4 2-10-10zM20 46L10 56l4 2 10-10z"/>'
    ),
    "smoke": icon(
        '<circle cx="20" cy="38" r="14"/><circle cx="36" cy="26" r="16"/>'
        '<circle cx="46" cy="42" r="13"/><circle cx="30" cy="46" r="12"/>'
    ),
    "arrow": icon(
        '<path d="M32 6a26 26 0 0 1 24 16l6-2-8 14-12-10 6-2a18 18 0 0 0-16-10z"/>'
        '<path d="M32 58a26 26 0 0 1-24-16l-6 2 8-14 12 10-6 2a18 18 0 0 0 16 10z"/>'
    ),
    "map-base": (
        f'<svg {NS} viewBox="0 0 400 400">'
        '<rect width="400" height="400" rx="24" fill="#0a1220"/>'
        '<rect x="14" y="14" width="372" height="372" rx="46" fill="#7f8658"/>'
        # dark jungle pockets (original layout, not a copy of any official map)
        '<g fill="#0a1220">'
        '<path d="M92 120l44-14 20 34-30 30-40-8z"/>'
        '<path d="M92 190l36 6 8 40-34 20-18-30z"/>'
        '<path d="M150 66l56-6 14 28-40 20-34-12z"/>'
        '<path d="M236 66l54 4 4 38-40 6-24-24z"/>'
        '<path d="M250 188l42 16 6 44-34 8-22-36z"/>'
        '<path d="M308 188l20 8-4 56-22-4z"/>'
        '<path d="M150 304l44-8 30 22-6 20-52-2z"/>'
        '<path d="M236 300l46-4 8 28-40 14-20-20z"/>'
        '<path d="M110 270l34 20-6 26-30-6z"/>'
        '<circle cx="186" cy="150" r="16"/><circle cx="216" cy="250" r="16"/>'
        '</g>'
        # lanes: left and top edge, mid diagonal, bottom and right edge
        '<g fill="none" stroke="#a9ae78" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">'
        '<path d="M56 344V56h288"/><path d="M56 344h288V56"/><path d="M56 344L344 56"/></g>'
        # river along the other diagonal
        '<path d="M52 52C110 92 150 130 200 190S290 270 348 348" fill="none" stroke="#1b8fc4" stroke-width="34" stroke-linecap="round"/>'
        # team bases
        '<circle cx="344" cy="56" r="92" fill="#e0584f" opacity="0.28"/>'
        '<circle cx="56" cy="344" r="92" fill="#4ab3e8" opacity="0.28"/>'
        '<circle cx="344" cy="56" r="58" fill="none" stroke="#e0584f" stroke-width="3" opacity="0.5"/>'
        '<circle cx="56" cy="344" r="58" fill="none" stroke="#4ab3e8" stroke-width="3" opacity="0.5"/>'
        # objective pits on the river
        '<g fill="#0a1220" opacity="0.6"><circle cx="128" cy="128" r="30"/><circle cx="272" cy="272" r="30"/></g>'
        '</svg>\n'
    ),
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, svg in ASSETS.items():
        (OUT / f"{name}.svg").write_text(svg, encoding="utf-8", newline="\n")
    print(f"gen_assets: wrote {len(ASSETS)} files to {OUT}")


if __name__ == "__main__":
    main()
