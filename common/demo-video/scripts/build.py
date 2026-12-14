"""Join recorded clips into one MP4.

usage: python3 -I build.py spec.json out.mp4
spec.json: [["clips/00-intro.webm", null, null], ["clips/01-admin.webm", 1.2, 48.5], ...]
Each entry is [file, start seconds or null, end seconds or null]. A null start skips the blank
frames a recording opens with; blank runs of 0.4 s or more inside a range are cut out.
"""

import json
import os
import statistics
import subprocess
import sys

FRAME = 0.04
SMALL = 64 * 40


def gray_frames(path, limit=None):
    args = ["ffmpeg", "-loglevel", "error"]
    if limit:
        args += ["-t", str(limit)]
    args += ["-i", path, "-fps_mode", "passthrough", "-vf", "scale=64:40,format=gray", "-f", "rawvideo", "-"]
    raw = subprocess.run(args, capture_output=True, check=True).stdout
    return [statistics.pstdev(raw[i : i + SMALL]) for i in range(0, len(raw) - SMALL + 1, SMALL)]


def lead_blank(path):
    for k, sd in enumerate(gray_frames(path, limit=20)):
        if sd > 8:
            return round(k * FRAME, 2)
    return 0


def blank_runs(path):
    runs, start = [], None
    for k, sd in enumerate(gray_frames(path) + [99]):
        if sd < 1.5 and start is None:
            start = k
        if sd >= 1.5 and start is not None:
            if (k - start) * FRAME >= 0.4:
                runs.append((start * FRAME, k * FRAME))
            start = None
    return runs


def expand(spec):
    out = []
    for path, a, b in spec:
        if a is None:
            a = lead_blank(path)
        lo, hi = a, b if b else 1e9
        for x, y in blank_runs(path):
            if y <= lo or x >= hi:
                continue
            if x > lo:
                out.append([path, round(lo, 2), round(x, 2)])
            lo = max(lo, y)
        out.append([path, round(lo, 2), b])
    return out


def main():
    spec_file, out = sys.argv[1], sys.argv[2]
    base = os.path.dirname(os.path.abspath(spec_file))
    spec = [[os.path.join(base, f) if not os.path.isabs(f) else f, a, b] for f, a, b in json.load(open(spec_file))]
    spec = expand(spec)
    args, parts = ["ffmpeg", "-loglevel", "error", "-y"], []
    for k, (path, a, b) in enumerate(spec):
        args += ["-i", path]
        trim = f"start={a}" + (f":end={b}" if b else "")
        parts.append(f"[{k}:v]trim={trim},setpts=PTS-STARTPTS,fps=25,format=yuv420p,scale=1440:900[v{k}]")
        print(os.path.basename(path), "in", a, "out", b)
    graph = ";".join(parts) + ";" + "".join(f"[v{k}]" for k in range(len(spec))) + f"concat=n={len(spec)}:v=1:a=0[out]"
    args += ["-filter_complex", graph, "-map", "[out]", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-movflags", "+faststart", out]
    subprocess.run(args, check=True)
    dur = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True
    ).stdout.strip()
    print("OUT", out, dur)


if __name__ == "__main__":
    main()
