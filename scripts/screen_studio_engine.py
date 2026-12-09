#!/opt/homebrew/opt/python@3.11/bin/python3.11
"""
Screen-Studio / Raycast-style deterministic 30fps browser capture + upbeat 128 BPM beat & SFX engine.
Usage:
  screen_studio_engine.py --html demo.html --out out.mp4 --duration 14.0 --clicks 1.2,4.5 --cuts 3.8,7.4 --seed 1
"""
import argparse
import math
import os
import random
import struct
import subprocess
import tempfile
import wave
from pathlib import Path
from playwright.sync_api import sync_playwright

FPS = 30
SAMPLE_RATE = 44100


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def generate_upbeat_wav(
    wav_path: str,
    duration: float,
    click_times: list[float],
    cut_times: list[float],
    seed: int,
) -> None:
    total_samples = int(duration * SAMPLE_RATE)
    bpm = 128.0
    beat_dur = 60.0 / bpm
    step16 = beat_dur * 0.25

    # Energetic major/pentatonic pop-tech riffs varied by seed
    bass_roots_bank = [
        [110.0, 110.0, 130.81, 146.83],  # A - C - D
        [98.0, 110.0, 130.81, 146.83],   # G - A - C - D
        [130.81, 146.83, 164.81, 196.0], # C - D - E - G
        [110.0, 130.81, 164.81, 146.83], # A - C - E - D
        [123.47, 146.83, 164.81, 196.0], # B - D - E - G
    ]
    roots = bass_roots_bank[(seed - 1) % len(bass_roots_bank)]
    arp_offsets = [2.0, 3.0, 4.0, 3.0, 5.0, 4.0, 3.0, 4.0]
    rng = random.Random(1000 + seed)
    # Pre-generate deterministic noise buffer (1s loop) for hats, claps, and swooshes
    noise_len = SAMPLE_RATE
    noise_buf = [rng.uniform(-1.0, 1.0) for _ in range(noise_len)]

    pcm = bytearray(total_samples * 4)
    lp_swoosh = 0.0

    for i in range(total_samples):
        t = i / SAMPLE_RATE
        bar_idx = int(t / (beat_dur * 4))
        root = roots[bar_idx % len(roots)]

        beat_pos = t % beat_dur
        beat_num = int(t / beat_dur) % 4
        half_beat_pos = t % (beat_dur * 0.5)
        step_idx = int(t / step16)
        step_pos = t % step16

        # 1. Punchy 128 BPM four-on-the-floor kick
        kick = 0.0
        if beat_pos < 0.16 and t < duration - 0.35:
            k_env = math.exp(-beat_pos * 24.0)
            k_freq = 48.0 + 105.0 * math.exp(-beat_pos * 42.0)
            kick = math.sin(2.0 * math.pi * k_freq * beat_pos) * k_env * 0.36

        # 2. Crisp clap/snare on beats 2 & 4
        clap = 0.0
        if beat_num in (1, 3) and beat_pos < 0.13 and t < duration - 0.35:
            n = noise_buf[i % noise_len]
            c_env = math.exp(-beat_pos * 28.0)
            tone = math.sin(2.0 * math.pi * 195.0 * beat_pos) * math.exp(-beat_pos * 40.0)
            clap = (n * 0.22 + tone * 0.14) * c_env

        # 3. Tight off-beat crisp hi-hat
        hat = 0.0
        off_pos = (t + beat_dur * 0.5) % beat_dur
        if off_pos < 0.055 and t < duration - 0.35:
            n = noise_buf[(i * 3) % noise_len]
            hat = n * math.exp(-off_pos * 68.0) * 0.09

        # 4. Bouncy syncopated synth bass (ducked slightly on kick)
        bass = 0.0
        if t < duration - 0.3:
            duck = 0.35 + 0.65 * clamp01(beat_pos / 0.11)
            oct_mult = 1.0 if int(t / (beat_dur * 0.5)) % 2 == 0 else 2.0
            b_env = math.exp(-half_beat_pos * 5.2)
            bf = root * oct_mult
            # Punchy triangle/sine mix
            b_wave = math.sin(2.0 * math.pi * bf * t) + 0.32 * math.sin(4.0 * math.pi * bf * t)
            bass = b_wave * b_env * duck * 0.17

        # 5. Bright plucky stereo synth melody
        arp_l = 0.0
        arp_r = 0.0
        if t < duration - 0.35 and (step_idx % 8 != 7):
            af = root * arp_offsets[step_idx % len(arp_offsets)]
            a_env = math.exp(-step_pos * 15.0)
            pluck = (
                math.sin(2.0 * math.pi * af * step_pos)
                + 0.25 * math.sin(4.0 * math.pi * af * step_pos)
            ) * a_env * 0.11
            pan = 0.78 if step_idx % 2 == 0 else 0.22
            arp_l = pluck * (1.0 - pan * 0.45)
            arp_r = pluck * (0.55 + pan * 0.45)

        # 6. Crisp UI mouse-click pop SFX
        click_sfx = 0.0
        for ct in click_times:
            dt = t - ct
            if 0.0 <= dt < 0.055:
                c_freq = 1450.0 * math.exp(-dt * 45.0) + 420.0
                click_sfx += math.sin(2.0 * math.pi * c_freq * dt) * math.exp(-dt * 75.0) * 0.32

        # 7. Whip-swoosh SFX on scene cuts
        swoosh_sfx = 0.0
        n_raw = noise_buf[(i * 7) % noise_len]
        lp_swoosh = lp_swoosh * 0.84 + n_raw * 0.16
        for st in cut_times:
            dt = t - st
            if -0.14 <= dt < 0.18:
                norm = (dt + 0.14) / 0.32
                env = math.sin(math.pi * clamp01(norm))
                swoosh_sfx += lp_swoosh * env * 0.26

        fade_in = clamp01(t / 0.12)
        fade_out = clamp01((duration - t) / 0.45)
        master = fade_in * fade_out * 0.9

        l_val = math.tanh((kick + clap + hat + bass + arp_l + click_sfx + swoosh_sfx) * master)
        r_val = math.tanh((kick + clap + hat + bass + arp_r + click_sfx + swoosh_sfx) * master)

        li = max(-32767, min(32767, int(l_val * 30000)))
        ri = max(-32767, min(32767, int(r_val * 30000)))
        struct.pack_into("<hh", pcm, i * 4, li, ri)

    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm)


def main() -> None:
    parser = argparse.ArgumentParser(description="Screen-Studio Playwright -> FFmpeg renderer")
    parser.add_argument("--html", required=True, help="Path to interactive demo HTML file")
    parser.add_argument("--out", required=True, help="Output MP4 path")
    parser.add_argument("--duration", type=float, default=14.0, help="Duration in seconds")
    parser.add_argument("--clicks", default="", help="Comma-separated click SFX timestamps (sec)")
    parser.add_argument("--cuts", default="", help="Comma-separated swoosh SFX timestamps (sec)")
    parser.add_argument("--seed", type=int, default=1, help="Audio melody variation seed")
    args = parser.parse_args()

    html_path = Path(args.html).resolve()
    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    clicks = [float(x) for x in args.clicks.split(",") if x.strip()]
    cuts = [float(x) for x in args.cuts.split(",") if x.strip()]
    total_frames = int(round(args.duration * FPS))

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name

    try:
        print(f"[audio] Generating {args.duration:.1f}s 128 BPM beat + SFX -> {out_path.name}")
        generate_upbeat_wav(wav_path, args.duration, clicks, cuts, args.seed)

        ffmpeg_cmd = [
            "/opt/homebrew/bin/ffmpeg",
            "-y",
            "-f", "image2pipe",
            "-vcodec", "mjpeg",
            "-framerate", str(FPS),
            "-i", "-",
            "-i", wav_path,
            "-c:v", "libx264",
            "-vf", "format=yuv420p",
            "-preset", "medium",
            "-crf", "17",
            "-vf", "scale=in_range=full:out_range=limited,format=yuv420p",
            "-color_range", "tv",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-movflags", "+faststart",
            "-shortest",
            str(out_path),
        ]

        ff = subprocess.Popen(
            ffmpeg_cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )

        print(f"[capture] Rendering {total_frames} deterministic frames at 1920x1080...")
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(
                viewport={"width": 1920, "height": 1080},
                device_scale_factor=1,
            )
            page.goto(f"file://{html_path}", wait_until="load")
            page.evaluate("document.fonts && document.fonts.ready")

            assert ff.stdin is not None
            for idx in range(total_frames):
                t = idx / FPS
                page.evaluate(f"window.renderAt({t:.6f})")
                jpg = page.screenshot(type="jpeg", quality=92)
                ff.stdin.write(jpg)

            ff.stdin.close()
            ff.stdin = None
            browser.close()

        _, stderr_bytes = ff.communicate()
        if ff.returncode != 0:
            raise RuntimeError(
                f"ffmpeg exited with {ff.returncode}:\n{stderr_bytes.decode(errors='ignore')}"
            )

        size_mb = out_path.stat().st_size / (1024 * 1024)
        print(f"[done] {out_path} ({args.duration:.2f}s, {size_mb:.2f} MB)")
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)


if __name__ == "__main__":
    main()
