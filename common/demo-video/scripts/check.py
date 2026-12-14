"""Check a built video (or a clip) before anyone sees it.

usage: python3 -I check.py video.mp4 [review_dir, default temp/demos/review/<video name>] [--every 4]
Reports blank runs and flashes (frames that differ sharply from both neighbours while the
neighbours match, as left behind by a bad join or a highlight toggling off and on), then writes
contact sheets of one frame every N seconds to review_dir for looking at by eye.
"""

import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

W, H = 160, 100


def frames(path):
    proc = subprocess.Popen(
        ["ffmpeg", "-loglevel", "error", "-i", path, "-vf", f"fps=25,scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"],
        stdout=subprocess.PIPE,
    )
    while True:
        buf = proc.stdout.read(W * H)
        if len(buf) < W * H:
            break
        yield np.frombuffer(buf, np.uint8).astype(np.int16)


def scan(path):
    blanks, flashes, start = [], [], None
    prev2 = prev = None
    k = 0
    for f in frames(path):
        if f.std() < 1.5:
            start = k if start is None else start
        elif start is not None:
            if k - start >= 3:
                blanks.append((start / 25, k / 25))
            start = None
        if prev2 is not None:
            d_prev = np.abs(prev - prev2).mean()
            d_next = np.abs(f - prev).mean()
            d_skip = np.abs(f - prev2).mean()
            if d_prev > 12 and d_next > 12 and d_skip < 4:
                flashes.append((k - 1) / 25)
        prev2, prev = prev, f
        k += 1
    if start is not None and k - start >= 3:
        blanks.append((start / 25, k / 25))
    return k / 25, blanks, flashes


def sheets(path, out_dir, every):
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(out_dir, "_f")
    os.makedirs(tmp, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-vf", f"fps=1/{every},scale=480:-1", os.path.join(tmp, "%04d.png")], check=True
    )
    files = sorted(os.listdir(tmp))
    made = []
    for n in range(0, len(files), 12):
        group = files[n : n + 12]
        imgs = [Image.open(os.path.join(tmp, f)) for f in group]
        w, h = imgs[0].size
        sheet = Image.new("RGB", (w * 3, (h + 22) * 4), "white")
        for i, (name, im) in enumerate(zip(group, imgs)):
            x, y = (i % 3) * w, (i // 3) * (h + 22)
            sheet.paste(im, (x, y + 22))
            secs = (int(name[:4]) - 1) * every
            ImageDraw.Draw(sheet).text((x + 6, y + 4), f"{secs // 60}:{secs % 60:02d}", fill="black")
        target = os.path.join(out_dir, f"sheet-{n // 12 + 1:02d}.png")
        sheet.save(target)
        made.append(target)
    for f in files:
        os.remove(os.path.join(tmp, f))
    os.rmdir(tmp)
    return made


def main():
    args = sys.argv[1:]
    every = 4
    if "--every" in args:
        i = args.index("--every")
        every = int(args[i + 1])
        del args[i : i + 2]
    path = args[0]
    # Review sheets are working files: under temp/ (ignored), never next to an output video in docs/.
    out_dir = args[1] if len(args) > 1 else os.path.join("temp", "demos", "review", os.path.splitext(os.path.basename(path))[0])
    length, blanks, flashes = scan(path)
    print(f"LENGTH {int(length // 60)}:{length % 60:04.1f}")
    print("BLANKS", [f"{a:.2f}-{b:.2f}" for a, b in blanks] or "none")
    print("FLASHES", [f"{t:.2f}" for t in flashes] or "none")
    for s in sheets(path, out_dir, every):
        print("SHEET", s)


if __name__ == "__main__":
    main()
