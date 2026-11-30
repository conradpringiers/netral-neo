"""Generate the Netral app icon (1024x1024) with a geometric N mark."""

from PIL import Image, ImageDraw

S = 4  # supersampling factor
W = 1024 * S
INK = (22, 22, 19, 255)
CREAM = (243, 238, 227, 255)
ACCENT = (143, 130, 255, 255)

img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# Rounded square backdrop
d.rounded_rectangle([0, 0, W - 1, W - 1], radius=236 * S, fill=INK)

# Left and right stems
stem_w = 62 * S
d.rounded_rectangle(
    [284 * S, 300 * S, 284 * S + stem_w, 724 * S], radius=stem_w // 2, fill=CREAM
)
d.rounded_rectangle(
    [678 * S, 300 * S, 678 * S + stem_w, 724 * S], radius=stem_w // 2, fill=CREAM
)

# Diagonal stroke with rounded caps
p1 = (315 * S, 300 * S + stem_w // 2)
p2 = (709 * S, 724 * S - stem_w // 2)
stroke = 64 * S
d.line([p1, p2], fill=ACCENT, width=stroke)
for p in (p1, p2):
    d.ellipse(
        [p[0] - stroke // 2, p[1] - stroke // 2, p[0] + stroke // 2, p[1] + stroke // 2],
        fill=ACCENT,
    )

# Tiny accent dot in the lower right, a quiet signature
d.ellipse([762 * S, 700 * S, 806 * S, 744 * S], fill=CREAM)

img = img.resize((1024, 1024), Image.LANCZOS)
img.save("assets/icon-source.png")
print("wrote assets/icon-source.png")
