"""Original starter templates (no third-party artwork). Each is real, editable Fabric.js JSON."""
from dataclasses import dataclass
from typing import Any

from app.models.template import TemplateCategory as C
from app.seeds.fabric import circle, design, rect, text, triangle

INK, VIOLET, BLUE, MINT, CREAM, WHITE = "#11152B", "#7565F5", "#35BDEB", "#26C99A", "#F7F4EE", "#FFFFFF"


@dataclass(frozen=True)
class TemplateSeed:
    slug: str
    name: str
    description: str
    category: C
    width: int
    height: int
    background: str
    objects: list[dict[str, Any]]

    @property
    def canvas(self) -> dict[str, Any]:
        return design(self.objects)


def _all() -> list[TemplateSeed]:
    T: list[TemplateSeed] = []

    # ---------------------------------------------------------------- social posts (1080 x 1080)
    T.append(TemplateSeed("minimal-promo-post", "Minimal Promotional Post", "A calm, airy sale announcement with a bold focal circle.", C.SOCIAL_POST, 1080, 1080, CREAM, [
        circle(790, 330, 250, VIOLET, name="Accent circle"),
        circle(930, 560, 110, MINT, name="Accent dot"),
        text("NEW SEASON", 90, 110, 500, 30, INK, weight=600, spacing=300, name="Eyebrow"),
        text("Summer\nSale", 90, 600, 800, 190, INK, font="Poppins", weight=700, line_height=0.95, name="Headline"),
        text("Up to 40% off selected styles.\nThis weekend only.", 90, 900, 600, 34, "#59647B", name="Body"),
        rect(90, 840, 120, 8, VIOLET, r=4, name="Divider"),
    ]))
    T.append(TemplateSeed("product-announcement", "Modern Product Announcement", "A dark, high-contrast launch post with layered shapes.", C.SOCIAL_POST, 1080, 1080, "#0B1020", [
        circle(760, 300, 300, VIOLET, opacity=0.35, name="Glow"),
        circle(240, 820, 240, BLUE, opacity=0.25, name="Glow secondary"),
        rect(90, 90, 230, 56, MINT, r=28, name="Badge"),
        text("JUST LAUNCHED", 90, 104, 230, 22, INK, weight=700, align="center", spacing=150, name="Badge label"),
        text("Meet\nNova One", 90, 330, 900, 170, WHITE, font="Space Grotesk", weight=700, line_height=0.98, name="Headline"),
        text("The smartest way to create, share and ship your ideas — all in one place.", 90, 720, 760, 38, "#B9C2DA", name="Body"),
        rect(90, 880, 280, 84, VIOLET, r=42, name="Button"),
        text("Learn more", 90, 905, 280, 32, WHITE, weight=600, align="center", name="Button label"),
    ]))
    T.append(TemplateSeed("quote-card", "Elegant Quote Card", "A refined serif quote layout for thoughtful posts.", C.SOCIAL_POST, 1080, 1350, "#F3EEFF", [
        rect(60, 60, 960, 1230, "#FFFFFF", r=24, name="Card"),
        text("“", 120, 150, 200, 320, VIOLET, font="Playfair Display", weight=700, name="Quote mark"),
        text("Design is intelligence made visible.", 120, 470, 840, 96, INK, font="Playfair Display", weight=700, line_height=1.15, name="Quote"),
        rect(120, 960, 90, 6, VIOLET, r=3, name="Divider"),
        text("ALINA MORETTI", 120, 1010, 600, 30, INK, weight=600, spacing=200, name="Author"),
        text("Creative Director", 120, 1060, 600, 28, "#59647B", name="Role"),
    ]))

    # ---------------------------------------------------------------- instagram stories (1080 x 1920)
    T.append(TemplateSeed("weekend-event-story", "Weekend Event Story", "A vertical story for events, pop-ups and launches.", C.INSTAGRAM_STORY, 1080, 1920, "#1B1147", [
        circle(640, 440, 420, VIOLET, opacity=0.55, name="Glow"),
        circle(380, 1520, 380, BLUE, opacity=0.3, name="Glow secondary"),
        text("LIVE MUSIC · FOOD · ART", 90, 220, 900, 30, MINT, weight=600, spacing=250, name="Eyebrow"),
        text("Night\nMarket", 90, 560, 900, 260, WHITE, font="Bebas Neue", weight=400, line_height=0.9, name="Headline"),
        text("Saturday 21 June\n6 PM – Midnight", 90, 1160, 900, 56, WHITE, font="Poppins", weight=500, name="Date"),
        rect(90, 1400, 420, 100, WHITE, r=50, name="Button"),
        text("Get tickets", 90, 1428, 420, 38, INK, weight=700, align="center", name="Button label"),
        text("@yourbrand", 90, 1740, 900, 34, "#B9B4E6", name="Handle"),
    ]))
    T.append(TemplateSeed("new-arrivals-story", "New Arrivals Story", "A bold, colourful story for product drops.", C.INSTAGRAM_STORY, 1080, 1920, "#26C99A", [
        rect(0, 1100, 1080, 820, INK, name="Panel"),
        circle(540, 760, 330, WHITE, name="Hero circle"),
        triangle(380, 560, 320, 280, VIOLET, name="Hero shape"),
        text("NEW\nARRIVALS", 90, 120, 900, 190, INK, font="Montserrat", weight=800, line_height=0.95, name="Headline"),
        text("Fresh drops, every Friday.", 90, 1230, 900, 64, WHITE, font="Poppins", weight=600, name="Subheading"),
        text("Swipe up to shop the collection", 90, 1400, 900, 38, "#B9C2DA", name="Body"),
        rect(90, 1600, 360, 96, MINT, r=48, name="Button"),
        text("Shop now", 90, 1626, 360, 36, INK, weight=700, align="center", name="Button label"),
    ]))

    # ---------------------------------------------------------------- youtube thumbnails (1280 x 720)
    T.append(TemplateSeed("bold-video-thumbnail", "Bold Video Thumbnail", "High-contrast thumbnail built to win the click.", C.YOUTUBE_THUMBNAIL, 1280, 720, "#FFD60A", [
        rect(0, 0, 560, 720, INK, name="Panel"),
        triangle(120, 360, 360, 320, VIOLET, name="Shape"),
        circle(1000, 360, 230, INK, name="Hero circle"),
        circle(1000, 360, 150, WHITE, name="Hero inner"),
        text("I TRIED\nTHIS FOR\n30 DAYS", 60, 70, 760, 150, WHITE, font="Bebas Neue", line_height=0.95, name="Headline"),
        text("THE RESULT?", 640, 600, 600, 70, INK, font="Bebas Neue", align="center", spacing=50, name="Hook"),
    ]))
    T.append(TemplateSeed("tutorial-thumbnail", "Tutorial Thumbnail", "A clean how-to thumbnail with a clear title block.", C.YOUTUBE_THUMBNAIL, 1280, 720, "#0F5BD8", [
        circle(920, 360, 340, BLUE, opacity=0.55, name="Glow"),
        circle(1040, 500, 200, VIOLET, opacity=0.6, name="Glow secondary"),
        rect(60, 70, 250, 62, MINT, r=12, name="Badge"),
        text("BEGINNER GUIDE", 60, 86, 250, 26, INK, weight=700, align="center", spacing=100, name="Badge label"),
        text("Learn Design\nin 10 Minutes", 60, 190, 900, 130, WHITE, font="Poppins", weight=800, line_height=1.02, name="Headline"),
        text("Step-by-step · No experience needed", 60, 590, 900, 40, "#D6E6FF", font="Poppins", weight=500, name="Subtitle"),
    ]))

    # ---------------------------------------------------------------- posters (1200 x 1800)
    T.append(TemplateSeed("business-promo-poster", "Business Promotion Poster", "A confident poster for offers, openings and announcements.", C.POSTER, 1200, 1800, "#F7F8FC", [
        rect(0, 0, 1200, 980, VIOLET, name="Hero block"),
        circle(930, 360, 260, BLUE, opacity=0.9, name="Hero circle"),
        circle(260, 700, 150, MINT, name="Hero dot"),
        triangle(560, 520, 360, 320, INK, opacity=0.9, name="Hero triangle"),
        text("GRAND\nOPENING", 80, 90, 900, 170, WHITE, font="Montserrat", weight=800, line_height=0.95, name="Headline"),
        text("Join us for a day of offers, music and good company.", 80, 1070, 800, 56, INK, font="Poppins", weight=600, name="Subheading"),
        text("Saturday · 10 AM – 8 PM\n24 Market Street, Your City", 80, 1330, 900, 44, "#59647B", name="Details"),
        rect(80, 1560, 380, 110, INK, r=55, name="Button"),
        text("www.yourbrand.com", 80, 1596, 380, 34, WHITE, weight=600, align="center", name="Button label"),
    ]))
    T.append(TemplateSeed("music-night-poster", "Music Night Poster", "A dark, atmospheric poster for gigs and festivals.", C.POSTER, 1200, 1800, "#0B1020", [
        circle(600, 640, 420, VIOLET, opacity=0.45, name="Glow"),
        circle(600, 640, 300, BLUE, opacity=0.4, name="Glow inner"),
        circle(600, 640, 170, "#0B1020", name="Disc"),
        text("LIVE", 80, 120, 1040, 60, MINT, weight=700, align="center", spacing=600, name="Eyebrow"),
        text("ELECTRIC\nNIGHTS", 80, 1060, 1040, 200, WHITE, font="Bebas Neue", align="center", line_height=0.92, name="Headline"),
        text("Friday 14 November · Doors 8 PM", 80, 1530, 1040, 42, "#B9C2DA", align="center", name="Date"),
        text("TICKETS AT YOURVENUE.COM", 80, 1640, 1040, 30, WHITE, weight=600, align="center", spacing=250, name="Footer"),
    ]))

    # ---------------------------------------------------------------- presentations (1920 x 1080)
    T.append(TemplateSeed("presentation-cover-modern", "Modern Presentation Cover", "A confident cover slide for pitches and reports.", C.PRESENTATION, 1920, 1080, INK, [
        circle(1480, 540, 380, VIOLET, opacity=0.6, name="Glow"),
        circle(1380, 760, 220, BLUE, opacity=0.55, name="Glow secondary"),
        rect(120, 150, 90, 8, MINT, r=4, name="Accent bar"),
        text("2026 STRATEGY", 120, 190, 900, 34, MINT, weight=600, spacing=300, name="Eyebrow"),
        text("Building the\nNext Chapter", 120, 340, 1100, 150, WHITE, font="Poppins", weight=700, line_height=1.02, name="Title"),
        text("Annual business review · Prepared by the Leadership Team", 120, 800, 1100, 36, "#B9C2DA", name="Subtitle"),
    ]))
    T.append(TemplateSeed("presentation-cover-minimal", "Minimal Report Cover", "A light, editorial title slide.", C.PRESENTATION, 1920, 1080, CREAM, [
        rect(1200, 0, 720, 1080, INK, name="Side panel"),
        circle(1560, 540, 200, VIOLET, name="Disc"),
        circle(1560, 540, 90, CREAM, name="Disc inner"),
        text("QUARTERLY REPORT", 120, 150, 900, 30, VIOLET, weight=700, spacing=300, name="Eyebrow"),
        text("Growth,\nSimplified.", 120, 330, 1000, 170, INK, font="Playfair Display", weight=700, line_height=1.05, name="Title"),
        text("Q3 · Insights and next steps", 120, 880, 900, 38, "#59647B", name="Subtitle"),
    ]))

    # ---------------------------------------------------------------- logo (1000 x 1000)
    T.append(TemplateSeed("geometric-logo", "Geometric Logo Lockup", "A simple symbol-and-wordmark logo you can restyle.", C.LOGO, 1000, 1000, WHITE, [
        rect(380, 200, 240, 240, INK, r=60, name="Symbol tile"),
        circle(500, 320, 70, VIOLET, name="Symbol circle"),
        triangle(560, 330, 90, 80, MINT, name="Symbol accent"),
        text("BRANDNAME", 100, 520, 800, 96, INK, font="Montserrat", weight=700, align="center", spacing=250, name="Wordmark"),
        text("CREATIVE STUDIO", 100, 650, 800, 30, "#59647B", weight=500, align="center", spacing=500, name="Tagline"),
    ]))

    # ---------------------------------------------------------------- business card (1050 x 600)
    T.append(TemplateSeed("simple-business-card", "Simple Business Card", "A clean card with room for your details.", C.BUSINESS_CARD, 1050, 600, WHITE, [
        rect(0, 0, 330, 600, INK, name="Side panel"),
        circle(165, 230, 80, VIOLET, name="Mark circle"),
        circle(215, 290, 34, MINT, name="Mark dot"),
        text("BRAND", 20, 380, 290, 30, WHITE, weight=700, align="center", spacing=400, name="Brand"),
        text("Alex Morgan", 400, 110, 600, 66, INK, font="Poppins", weight=700, name="Name"),
        text("Creative Director", 400, 200, 600, 32, VIOLET, weight=600, name="Role"),
        rect(400, 280, 70, 6, VIOLET, r=3, name="Divider"),
        text("+1 (555) 123-4567\nalex@yourbrand.com\nwww.yourbrand.com", 400, 340, 600, 30, "#59647B", line_height=1.5, name="Contact"),
    ]))

    # ---------------------------------------------------------------- banner (1500 x 500)
    T.append(TemplateSeed("gradient-wave-banner", "Wide Promo Banner", "A wide banner for headers, ads and social covers.", C.BANNER, 1500, 500, VIOLET, [
        circle(1250, 250, 240, BLUE, opacity=0.75, name="Shape"),
        circle(1080, 360, 120, MINT, opacity=0.8, name="Shape secondary"),
        text("Create without limits.", 80, 130, 900, 90, WHITE, font="Poppins", weight=700, name="Headline"),
        text("Everything you need to design, share and grow.", 80, 260, 900, 36, "#EEEAFF", name="Subtitle"),
        rect(80, 350, 240, 72, WHITE, r=36, name="Button"),
        text("Get started", 80, 369, 240, 30, INK, weight=700, align="center", name="Button label"),
    ]))

    # ---------------------------------------------------------------- invitation (1080 x 1512)
    T.append(TemplateSeed("elegant-event-invitation", "Elegant Event Invitation", "A formal invitation with an elegant serif layout.", C.INVITATION, 1080, 1512, "#FBF8F2", [
        rect(50, 50, 980, 1412, "#FBF8F2", r=0, stroke=VIOLET, stroke_width=4, name="Frame"),
        circle(540, 300, 90, VIOLET, opacity=0.18, name="Ornament"),
        circle(540, 300, 46, VIOLET, name="Ornament inner"),
        text("YOU ARE INVITED", 100, 470, 880, 30, VIOLET, weight=600, align="center", spacing=500, name="Eyebrow"),
        text("Annual Gala\nDinner", 100, 560, 880, 120, INK, font="Playfair Display", weight=700, align="center", line_height=1.1, name="Title"),
        text("Join us for an evening of music,\ngood food and great company.", 100, 880, 880, 38, "#59647B", font="Lora", align="center", line_height=1.4, name="Message"),
        text("Saturday, 12 December · 7 PM\nThe Grand Hall, 1 Central Avenue", 100, 1120, 880, 40, INK, font="Lora", weight=600, align="center", line_height=1.45, name="Details"),
        text("RSVP · hello@yourbrand.com", 100, 1340, 880, 28, VIOLET, weight=600, align="center", spacing=200, name="RSVP"),
    ]))
    return T


TEMPLATES: list[TemplateSeed] = _all()
