"""Track pixel-preserving edits derived from the approved v0.9 atlas sheets.

Usage: python scripts/prepare-091-art.py <checkout of unedited v0.9>
Pillow is only needed to regenerate the checked-in sheets.
"""
from pathlib import Path
import sys

from PIL import Image

source = Path(sys.argv[1]) / 'public/art'
target = Path(__file__).resolve().parents[1] / 'public/art'


def cell(sheet, index, width, height):
    x = index % (sheet.width // width) * width
    y = index // (sheet.width // width) * height
    return sheet.crop((x, y, x + width, y + height))


def save_cell(sheet, index, frame):
    x = index % (sheet.width // frame.width) * frame.width
    y = index // (sheet.width // frame.width) * frame.height
    sheet.paste(frame, (x, y))


# Each foot comes from the same species' approved frontal pose. The head,
# torso, and cape keep their pixels. Both feet still share the ground pivot.
for name, split_y in [('tiger', 75), ('monkey', 76), ('panda', 75), ('dragon', 75)]:
    path = Path('characters/species') / name / 'chibi.png'
    sheet = Image.open(source / path).convert('RGBA')
    front = cell(sheet, 0, 92, 86)
    stride = [1, -3, -6, -2, 1, 2]
    for index in range(6):
        result = front.copy()
        result.paste((0, 0, 0, 0), (0, split_y, 92, 86))
        for left, right, step in [(0, 46, stride[index]), (46, 92, stride[(index + 3) % 6])]:
            shoe = front.crop((left, split_y, right, 85))
            if step >= 0:
                shoe = shoe.resize((shoe.width, shoe.height + step), Image.Resampling.NEAREST)
            result.alpha_composite(shoe, (left, split_y + min(step, 0)))
        save_cell(sheet, 20 + index, result)
    sheet.save(target / path, optimize=True)


def unmatte(image):
    """Clear dark surplus edge fields while retaining outlines near colored pixels."""
    pixels = image.load()
    dark = [(x, y) for y in range(image.height) for x in range(image.width)
            if (pixel := pixels[x, y])[3] and max(pixel[:3]) <= 20]
    for x, y in dark:
        if all(max(pixels[a, b][:3]) <= 20 or not pixels[a, b][3]
               for a in range(max(0, x - 2), min(image.width, x + 3))
               for b in range(max(0, y - 2), min(image.height, y + 3))):
            pixels[x, y] = (0, 0, 0, 0)
    return image


# Remove the baked beam/halos. The actual attack VFX are layered separately
# from the fixed cast target in the engine, so the body can't change design.
for name, side, pivot in [('shark', 192, 152), ('kraken', 256, 202)]:
    path = Path('enemies/water') / (name + '.png')
    sheet = Image.open(source / path).convert('RGBA')
    original = sheet.copy()
    for index, (width, height) in enumerate([(1, 1), (.97, .97), (.95, .95), (1.01, .98), (1.01, 1.02), (1, 1)]):
        body = cell(original, index, side, side)
        if name == 'kraken':
            body = unmatte(body)
        size = (round(side * width), round(side * height))
        moved = body.resize(size, Image.Resampling.NEAREST)
        frame = Image.new('RGBA', (side, side))
        frame.alpha_composite(moved, ((side - size[0]) // 2, pivot - round(pivot * height)))
        save_cell(sheet, 12 + index, frame)
    if name == 'kraken':
        for index in [*range(12), *range(18, 24)]:
            save_cell(sheet, index, unmatte(cell(original, index, side, side)))
    sheet.save(target / path, optimize=True)
