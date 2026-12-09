"""Renders a template's serialized Fabric JSON to a small standalone SVG used as its gallery thumbnail.

This is a deliberate, simple renderer covering the object types the starter templates use (Rect, Circle,
Triangle, Textbox). It reads the same JSON the editor loads, so the thumbnail always reflects the real design.
"""
from typing import Any
from xml.sax.saxutils import escape

_CHAR_W = 0.5  # average glyph width as a fraction of font size (good enough for wrapping previews)


def _wrap(content: str, width: float, size: float, spacing: float) -> list[str]:
    per_char = size * _CHAR_W + spacing / 1000 * size
    max_chars = max(1, int(width / per_char))
    lines: list[str] = []
    for para in content.split("\n"):
        line = ""
        for word in para.split(" "):
            candidate = f"{line} {word}".strip()
            if len(candidate) <= max_chars or not line:
                line = candidate
            else:
                lines.append(line)
                line = word
        lines.append(line)
    return lines


def _fill(v: Any) -> str:
    return v if isinstance(v, str) else "none"


def _common(o: dict[str, Any]) -> str:
    parts = [f'fill="{_fill(o.get("fill"))}"']
    if o.get("opacity", 1) != 1:
        parts.append(f'opacity="{o["opacity"]}"')
    if o.get("stroke") and o.get("strokeWidth"):
        parts.append(f'stroke="{o["stroke"]}" stroke-width="{o["strokeWidth"]}"')
    if o.get("angle"):
        parts.append(f'transform="rotate({o["angle"]} {o["left"]} {o["top"]})"')
    return " ".join(parts)


def render_svg(canvas_json: dict[str, Any], width: int, height: int, background: str) -> bytes:
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">']
    if background != "transparent":
        out.append(f'<rect width="{width}" height="{height}" fill="{background}"/>')
    for o in canvas_json.get("objects", []):
        t = o.get("type")
        if t == "Rect":
            out.append(f'<rect x="{o["left"]}" y="{o["top"]}" width="{o["width"]}" height="{o["height"]}" rx="{o.get("rx", 0)}" {_common(o)}/>')
        elif t == "Circle":
            r = o["radius"]
            out.append(f'<circle cx="{o["left"] + r}" cy="{o["top"] + r}" r="{r}" {_common(o)}/>')
        elif t == "Triangle":
            x, y, w, h = o["left"], o["top"], o["width"], o["height"]
            out.append(f'<polygon points="{x + w / 2},{y} {x + w},{y + h} {x},{y + h}" {_common(o)}/>')
        elif t == "Textbox":
            size = o["fontSize"]
            spacing = o.get("charSpacing", 0)
            lines = _wrap(o["text"], o["width"], size, spacing)
            anchor, x = {"center": ("middle", o["left"] + o["width"] / 2), "right": ("end", o["left"] + o["width"])}.get(o.get("textAlign"), ("start", o["left"]))
            attrs = (
                f'font-family="{escape(o.get("fontFamily", "Inter"))}, Arial, sans-serif" font-size="{size}" font-weight="{o.get("fontWeight", 400)}" '
                f'font-style="{o.get("fontStyle", "normal")}" text-anchor="{anchor}" letter-spacing="{spacing / 1000 * size:.2f}" {_common(o)}'
            )
            spans = "".join(
                f'<tspan x="{x}" y="{o["top"] + size * 0.95 + i * size * o.get("lineHeight", 1.16) * 1.13:.1f}">{escape(line)}</tspan>' for i, line in enumerate(lines)
            )
            out.append(f"<text {attrs}>{spans}</text>")
    out.append("</svg>")
    return "".join(out).encode("utf-8")
