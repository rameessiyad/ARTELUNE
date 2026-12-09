"""Content-based validation of uploaded images.

Nothing here trusts the client's filename or Content-Type: the file type is decided from the bytes,
dimensions are parsed from the real headers (so corrupt files are rejected), and SVG is rebuilt from a strict
allow-list so scripts, event handlers, external references and entity tricks cannot survive.
"""
import re
import struct
import xml.etree.ElementTree as ET
from dataclasses import dataclass

MAX_PIXELS = 50_000_000  # ~7000x7000; guards against decompression bombs in browsers/exporters


class InvalidImage(ValueError):
    """Raised when bytes are not a valid, safe image of an allowed type."""


@dataclass(frozen=True)
class ImageInfo:
    file_type: str  # "png" | "jpg" | "webp" | "svg"
    mime_type: str
    extension: str  # canonical extension used for the storage key
    width: int | None
    height: int | None
    data: bytes  # bytes to store (SVG is the sanitized rewrite; others are unchanged)


# file_type -> (mime, accepted filename extensions)
ALLOWED: dict[str, tuple[str, frozenset[str]]] = {
    "png": ("image/png", frozenset({"png"})),
    "jpg": ("image/jpeg", frozenset({"jpg", "jpeg"})),
    "webp": ("image/webp", frozenset({"webp"})),
    "svg": ("image/svg+xml", frozenset({"svg"})),
}


# ---------------------------------------------------------------------------- raster formats
def _png_size(d: bytes) -> tuple[int, int]:
    if len(d) < 33 or d[12:16] != b"IHDR":
        raise InvalidImage("Corrupt PNG file")
    w, h = struct.unpack(">II", d[16:24])
    return w, h


_SOF = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}


def _jpeg_size(d: bytes) -> tuple[int, int]:
    i = 2
    n = len(d)
    while i + 4 <= n:
        if d[i] != 0xFF:
            i += 1
            continue
        marker = d[i + 1]
        if marker == 0xFF:
            i += 1
            continue
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
            i += 2
            continue
        seg_len = struct.unpack(">H", d[i + 2 : i + 4])[0]
        if marker in _SOF:
            if i + 9 > n:
                break
            h, w = struct.unpack(">HH", d[i + 5 : i + 9])
            return w, h
        i += 2 + seg_len
    raise InvalidImage("Corrupt JPEG file")


def _webp_size(d: bytes) -> tuple[int, int]:
    chunk = d[12:16]
    try:
        if chunk == b"VP8X":
            return 1 + int.from_bytes(d[24:27], "little"), 1 + int.from_bytes(d[27:30], "little")
        if chunk == b"VP8 ":
            w, h = struct.unpack("<HH", d[26:30])
            return w & 0x3FFF, h & 0x3FFF
        if chunk == b"VP8L":
            bits = int.from_bytes(d[21:25], "little")
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    except struct.error:
        pass
    raise InvalidImage("Corrupt WebP file")


# ---------------------------------------------------------------------------- SVG sanitizer
SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"

_ALLOWED_TAGS = frozenset({
    "svg", "g", "defs", "title", "desc", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
    "text", "tspan", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "symbol", "use",
})
_ALLOWED_ATTRS = frozenset({
    "id", "class", "d", "x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "width", "height", "viewBox",
    "preserveAspectRatio", "points", "transform", "fill", "fill-opacity", "fill-rule", "clip-rule", "stroke",
    "stroke-width", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset",
    "stroke-miterlimit", "opacity", "offset", "stop-color", "stop-opacity", "gradientUnits", "gradientTransform",
    "fx", "fy", "spreadMethod", "clip-path", "mask", "maskUnits", "clipPathUnits", "font-family", "font-size",
    "font-weight", "font-style", "text-anchor", "dominant-baseline", "letter-spacing", "dx", "dy", "style",
    "version", "href", "xml:space",
})
_URL_REF = re.compile(r"url\(\s*['\"]?#[\w\-.:]+['\"]?\s*\)")
_BAD_VALUE = re.compile(r"javascript:|data:|expression\s*\(|@import|behavior\s*:|-moz-binding|<|>|&#", re.I)
_UNSAFE_URL = re.compile(r"url\(\s*(?!['\"]?#)", re.I)  # any url(...) that is not a local #fragment
_DOCTYPE = re.compile(rb"<!\s*(DOCTYPE|ENTITY)", re.I)
_LENGTH = re.compile(r"^\s*([0-9]*\.?[0-9]+)\s*(px)?\s*$")
_ID = re.compile(r"^[\w\-.:]+$")


def _local(tag: str) -> tuple[str | None, str]:
    if tag.startswith("{"):
        ns, _, name = tag[1:].partition("}")
        return ns, name
    return None, tag


def _clean_style(value: str) -> str | None:
    if _BAD_VALUE.search(value) or _UNSAFE_URL.search(value):
        return None
    kept = []
    for decl in value.split(";"):
        prop = decl.split(":", 1)[0].strip().lower()
        if prop and re.fullmatch(r"[a-z\-]+", prop) and prop in _ALLOWED_ATTRS:
            kept.append(decl.strip())
    return ";".join(kept) or None


def _clean_element(el: ET.Element, depth: int = 0) -> ET.Element | None:
    ns, name = _local(el.tag)
    if ns not in (SVG_NS, None) or name not in _ALLOWED_TAGS or depth > 40:
        return None
    clean = ET.Element(f"{{{SVG_NS}}}{name}")
    for raw, value in el.attrib.items():
        a_ns, a_name = _local(raw)
        if a_ns == XLINK_NS and a_name == "href":
            a_name = "href"
        elif a_ns == "http://www.w3.org/XML/1998/namespace" and a_name == "space":
            a_name = "xml:space"
        elif a_ns is not None:
            continue
        if a_name not in _ALLOWED_ATTRS or a_name.lower().startswith("on"):
            continue
        if a_name == "href":
            if name != "use" or not value.startswith("#") or not _ID.match(value[1:]):
                continue  # only same-document <use> references; no external or data: URLs
        elif a_name == "style":
            cleaned = _clean_style(value)
            if cleaned is None:
                continue
            value = cleaned
        else:
            if _BAD_VALUE.search(value) or _UNSAFE_URL.search(value):
                continue
        clean.set(a_name if a_name != "href" else f"{{{XLINK_NS}}}href", value)
    if name in ("text", "tspan", "title", "desc") and el.text:
        clean.text = el.text
    for child in el:
        kept = _clean_element(child, depth + 1)
        if kept is not None:
            if child.tail and name in ("text", "tspan"):
                kept.tail = child.tail
            clean.append(kept)
    return clean


def _svg_length(value: str | None) -> float | None:
    m = _LENGTH.match(value or "")
    return float(m.group(1)) if m else None


def sanitize_svg(data: bytes, max_bytes: int) -> tuple[bytes, int, int]:
    """Returns (safe_svg_bytes, width, height). Raises InvalidImage if it can't be made safe."""
    if len(data) > max_bytes:
        raise InvalidImage(f"SVG is too large (max {max_bytes // 1024} KB)")
    if _DOCTYPE.search(data):
        raise InvalidImage("SVG files with a DOCTYPE or entities are not allowed")
    try:
        root = ET.fromstring(data)
    except ET.ParseError:
        raise InvalidImage("Invalid SVG file") from None
    ns, name = _local(root.tag)
    if name != "svg" or ns != SVG_NS:
        raise InvalidImage("Invalid SVG file")
    clean = _clean_element(root)
    if clean is None:
        raise InvalidImage("Invalid SVG file")

    width = _svg_length(clean.get("width"))
    height = _svg_length(clean.get("height"))
    vb = clean.get("viewBox", "")
    parts = [p for p in re.split(r"[\s,]+", vb.strip()) if p]
    if len(parts) == 4:
        try:
            vb_w, vb_h = float(parts[2]), float(parts[3])
        except ValueError:
            raise InvalidImage("Invalid SVG viewBox") from None
        width = width or vb_w
        height = height or vb_h
        if width and not clean.get("height") and vb_w:
            height = width * vb_h / vb_w
    if not width or not height or width <= 0 or height <= 0:
        raise InvalidImage("SVG must declare a size (width/height or viewBox)")
    if width * height > MAX_PIXELS:
        raise InvalidImage("Image dimensions are too large")
    # Fabric/browsers need explicit pixel size to place the image correctly.
    clean.set("width", f"{width:g}")
    clean.set("height", f"{height:g}")
    ET.register_namespace("", SVG_NS)
    ET.register_namespace("xlink", XLINK_NS)
    out = ET.tostring(clean, encoding="utf-8", xml_declaration=False)
    return out, int(round(width)), int(round(height))


# ---------------------------------------------------------------------------- entry point
def _looks_like_svg(d: bytes) -> bool:
    head = d[:2048].lstrip(b"\xef\xbb\xbf \t\r\n")
    return head.startswith(b"<") and b"<svg" in d[:4096].lower()


def inspect_image(data: bytes, max_svg_bytes: int) -> ImageInfo:
    """Detects the real type from content and validates it. Raises InvalidImage."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        file_type, (w, h) = "png", _png_size(data)
    elif data.startswith(b"\xff\xd8\xff"):
        file_type, (w, h) = "jpg", _jpeg_size(data)
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        file_type, (w, h) = "webp", _webp_size(data)
    elif _looks_like_svg(data):
        safe, sw, sh = sanitize_svg(data, max_svg_bytes)
        return ImageInfo("svg", "image/svg+xml", "svg", sw, sh, safe)
    else:
        raise InvalidImage("Unsupported file type. Upload a PNG, JPEG, WebP or SVG image.")
    if w <= 0 or h <= 0 or w * h > MAX_PIXELS:
        raise InvalidImage("Image dimensions are invalid or too large")
    mime, _ = ALLOWED[file_type]
    return ImageInfo(file_type, mime, "jpg" if file_type == "jpg" else file_type, w, h, data)
