"""Tiny builders for Fabric.js 6 object JSON (the format the editor saves and loads).

Every object gets a stable `id` and a human-readable `name` so the layers panel looks right on first open.
"""
from typing import Any

FABRIC_VERSION = "6.9.1"
_counter = 0


def _base(name: str, left: float, top: float, angle: float, opacity: float, prefix: str) -> dict[str, Any]:
    global _counter
    _counter += 1
    return {
        "version": FABRIC_VERSION, "originX": "left", "originY": "top", "left": round(left, 2), "top": round(top, 2),
        "angle": angle, "scaleX": 1, "scaleY": 1, "flipX": False, "flipY": False, "opacity": opacity, "visible": True,
        "stroke": None, "strokeWidth": 0, "strokeUniform": True, "id": f"{prefix}-{_counter}", "name": name,
    }


def rect(x: float, y: float, w: float, h: float, fill: str, *, r: float = 0, opacity: float = 1, angle: float = 0, name: str = "Rectangle",
         stroke: str | None = None, stroke_width: float = 0) -> dict[str, Any]:
    o = _base(name, x, y, angle, opacity, "rect")
    o.update({"type": "Rect", "width": w, "height": h, "fill": fill, "rx": r, "ry": r, "stroke": stroke, "strokeWidth": stroke_width})
    return o


def circle(cx: float, cy: float, r: float, fill: str, *, opacity: float = 1, name: str = "Circle", stroke: str | None = None, stroke_width: float = 0) -> dict[str, Any]:
    o = _base(name, cx - r, cy - r, 0, opacity, "circle")
    o.update({"type": "Circle", "radius": r, "fill": fill, "startAngle": 0, "endAngle": 360, "stroke": stroke, "strokeWidth": stroke_width})
    return o


def triangle(x: float, y: float, w: float, h: float, fill: str, *, opacity: float = 1, angle: float = 0, name: str = "Triangle") -> dict[str, Any]:
    o = _base(name, x, y, angle, opacity, "tri")
    o.update({"type": "Triangle", "width": w, "height": h, "fill": fill})
    return o


def text(content: str, x: float, y: float, w: float, size: float, fill: str, *, font: str = "Inter", weight: int = 400, align: str = "left",
         spacing: float = 0, line_height: float = 1.15, italic: bool = False, opacity: float = 1, name: str | None = None) -> dict[str, Any]:
    o = _base(name or content.split("\n")[0][:28], x, y, 0, opacity, "text")
    o.update({
        "type": "Textbox", "text": content, "width": w, "fontSize": size, "fill": fill, "fontFamily": font, "fontWeight": weight,
        "fontStyle": "italic" if italic else "normal", "textAlign": align, "charSpacing": spacing, "lineHeight": line_height,
        "underline": False, "linethrough": False, "styles": [], "splitByGrapheme": False,
    })
    return o


def design(objects: list[dict[str, Any]]) -> dict[str, Any]:
    return {"version": FABRIC_VERSION, "objects": objects}
