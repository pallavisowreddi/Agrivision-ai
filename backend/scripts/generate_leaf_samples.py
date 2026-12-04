import os
from PIL import Image, ImageDraw, ImageFilter

out_dir = "test_images/leaves"
os.makedirs(out_dir, exist_ok=True)
w, h = 800, 600

# 1. Maize Northern Leaf Blight
base = Image.new("RGB", (w, h), (45, 125, 45))
draw = ImageDraw.Draw(base)
for y in range(0, h, 6):
    draw.line([(0, y), (w, y)], fill=(40, 115 + (y % 12), 40), width=2)
for (cx, cy, rx, ry) in [(300, 250, 140, 35), (520, 340, 160, 40), (220, 420, 110, 30)]:
    draw.ellipse([cx - rx - 8, cy - ry - 6, cx + rx + 8, cy + ry + 6], fill=(130, 140, 50))
    draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(155, 125, 75))
    draw.ellipse([cx - rx + 5, cy - ry + 4, cx + rx - 5, cy + ry - 4], fill=(125, 95, 55))
base = base.filter(ImageFilter.GaussianBlur(1.2))
base.save(os.path.join(out_dir, "maize_northern_leaf_blight.jpg"), quality=92)

# 2. Wheat Stripe Rust
base_w = Image.new("RGB", (w, h), (55, 140, 50))
draw_w = ImageDraw.Draw(base_w)
for x in range(0, w, 8):
    draw_w.line([(x, 0), (x, h)], fill=(50, 130, 45), width=2)
for stripe_x in [240, 320, 400, 480, 560]:
    for y in range(40, h - 40, 16):
        draw_w.ellipse([stripe_x - 6, y - 6, stripe_x + 6, y + 6], fill=(225, 145, 20))
        draw_w.ellipse([stripe_x - 3, y - 3, stripe_x + 3, y + 3], fill=(245, 165, 30))
base_w = base_w.filter(ImageFilter.GaussianBlur(1.0))
base_w.save(os.path.join(out_dir, "wheat_stripe_rust.jpg"), quality=92)

# 3. Rice Leaf Blast
base_r = Image.new("RGB", (w, h), (40, 130, 40))
draw_r = ImageDraw.Draw(base_r)
for y in range(0, h, 7):
    draw_r.line([(0, y), (w, y)], fill=(35, 120, 35), width=2)
for (cx, cy) in [(280, 200), (450, 320), (320, 440), (580, 220)]:
    pts = [(cx - 70, cy), (cx, cy - 22), (cx + 70, cy), (cx, cy + 22)]
    draw_r.polygon(pts, fill=(110, 60, 40))
    pts_inner = [(cx - 45, cy), (cx, cy - 14), (cx + 45, cy), (cx, cy + 14)]
    draw_r.polygon(pts_inner, fill=(185, 185, 180))
base_r = base_r.filter(ImageFilter.GaussianBlur(1.2))
base_r.save(os.path.join(out_dir, "rice_leaf_blast.jpg"), quality=92)

# 4. Cotton Angular Leaf Spot
base_c = Image.new("RGB", (w, h), (38, 120, 45))
draw_c = ImageDraw.Draw(base_c)
for (cx, cy, s) in [(250, 220, 45), (420, 310, 55), (310, 430, 40), (550, 240, 48)]:
    draw_c.rectangle([cx - s, cy - s, cx + s, cy + s], fill=(75, 45, 30))
    draw_c.rectangle([cx - s + 6, cy - s + 6, cx + s - 6, cy + s - 6], fill=(50, 30, 20))
base_c = base_c.filter(ImageFilter.GaussianBlur(1.4))
base_c.save(os.path.join(out_dir, "cotton_bacterial_blight.jpg"), quality=92)

# 5. Sunflower Alternaria Blight
base_s = Image.new("RGB", (w, h), (48, 135, 48))
draw_s = ImageDraw.Draw(base_s)
for (cx, cy, r) in [(300, 260, 65), (510, 330, 75), (240, 430, 50)]:
    draw_s.ellipse([cx - r - 12, cy - r - 12, cx + r + 12, cy + r + 12], fill=(160, 160, 40))
    for ring in range(r, 10, -12):
        draw_s.ellipse([cx - ring, cy - ring, cx + ring, cy + ring], fill=(70 + (ring % 20), 45, 30))
base_s = base_s.filter(ImageFilter.GaussianBlur(1.2))
base_s.save(os.path.join(out_dir, "sunflower_alternaria_blight.jpg"), quality=92)

print("Generated all sample leaf images successfully!")
