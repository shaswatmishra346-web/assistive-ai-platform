"""
Assistive AI Platform — Real Pipeline Benchmark Script

Measures real Avg / P50 / P95 latency and FPS for:
  - YOLOv8n ONNX object detection
  - EasyOCR text recognition
  - BLIP / VLM scene description (optional)
  - Sequential vs parallel (ThreadPoolExecutor) detection + OCR speedup

Usage (from backend/):
  python scripts/benchmark.py --runs 10
  python scripts/benchmark.py --image ../test_valid.jpg --runs 10 --include-vlm
  python scripts/benchmark.py --runs 10 --output benchmark_report.md
"""

from __future__ import annotations

import argparse
import os
import statistics
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = min(len(ordered) - 1, round((pct / 100.0) * (len(ordered) - 1)))
    return ordered[idx]


def summarize(times_ms: list[float]) -> tuple[float, float, float, float]:
    avg = statistics.mean(times_ms)
    p50 = percentile(times_ms, 50)
    p95 = percentile(times_ms, 95)
    fps = 1000.0 / avg if avg > 0 else 0.0
    return avg, p50, p95, fps


def run_benchmark(image_path: Path, runs: int, include_vlm: bool) -> str:
    if not image_path.exists():
        raise FileNotFoundError(f"Benchmark image not found: {image_path}")

    img = cv2.imread(str(image_path))
    if img is None:
        raise ValueError(f"Could not decode image: {image_path}")

    h, w = img.shape[:2]

    from app.services.object_detection_service import get_object_detection_service
    from app.services.ocr_service import get_ocr_service

    det_service = get_object_detection_service()
    ocr_service = get_ocr_service()

    # Warm-up pass (excluded from measurements)
    det_service.detect_objects(img)
    ocr_service.recognize_text(img)

    # 1. YOLO only
    yolo_ms: list[float] = []
    det_count = 0
    for _ in range(runs):
        t0 = time.perf_counter()
        out = det_service.detect_objects(img)
        yolo_ms.append((time.perf_counter() - t0) * 1000.0)
        det_count = len(out.get("detections", []))

    # 2. OCR only
    ocr_ms: list[float] = []
    ocr_count = 0
    for _ in range(runs):
        t0 = time.perf_counter()
        out_ocr = ocr_service.recognize_text(img)
        ocr_ms.append((time.perf_counter() - t0) * 1000.0)
        ocr_count = len(out_ocr)

    # 3. Sequential (YOLO -> OCR)
    seq_ms: list[float] = []
    for _ in range(runs):
        t0 = time.perf_counter()
        det_service.detect_objects(img)
        ocr_service.recognize_text(img)
        seq_ms.append((time.perf_counter() - t0) * 1000.0)

    # 4. Parallel (ThreadPoolExecutor: YOLO || OCR)
    par_ms: list[float] = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        for _ in range(runs):
            t0 = time.perf_counter()
            f_det = pool.submit(det_service.detect_objects, img)
            f_ocr = pool.submit(ocr_service.recognize_text, img)
            f_det.result()
            f_ocr.result()
            par_ms.append((time.perf_counter() - t0) * 1000.0)

    rows = [
        ("YOLOv8n (ONNX)", *summarize(yolo_ms), f"{det_count} objects"),
        ("EasyOCR", *summarize(ocr_ms), f"{ocr_count} text"),
        ("Sequential (YOLO -> OCR)", *summarize(seq_ms), "baseline"),
        ("Parallel (YOLO || OCR)", *summarize(par_ms), "ThreadPoolExecutor"),
    ]

    # 5. Optional VLM pass (BLIP/LLaVA)
    if include_vlm:
        from app.services.vlm_service import get_vlm_service

        vlm_service = get_vlm_service()
        vlm_ms: list[float] = []
        vlm_source = "unknown"
        vlm_runs = max(1, min(3, runs))
        for _ in range(vlm_runs):
            t0 = time.perf_counter()
            vlm_out = vlm_service.describe_scene(img)
            vlm_ms.append((time.perf_counter() - t0) * 1000.0)
            vlm_source = str(vlm_out.get("source", "unknown"))
        rows.append((f"VLM ({vlm_source})", *summarize(vlm_ms), f"{vlm_runs} runs"))

    seq_avg = statistics.mean(seq_ms)
    par_avg = statistics.mean(par_ms)
    speedup_pct = ((seq_avg - par_avg) / seq_avg * 100.0) if seq_avg > 0 else 0.0

    lines = [
        "# Assistive AI Platform — Benchmark Report",
        "",
        f"- **Image:** `{image_path.name}` ({w}×{h})",
        f"- **Measured runs:** {runs} (plus 1 warm-up)",
        f"- **CPU cores:** {os.cpu_count() or 'unknown'}",
        "",
        "| Stage | Avg (ms) | P50 (ms) | P95 (ms) | Est. FPS | Notes |",
        "| :--- | ---: | ---: | ---: | ---: | :--- |",
    ]
    for name, avg, p50, p95, fps, note in rows:
        lines.append(
            f"| **{name}** | {avg:.1f} | {p50:.1f} | {p95:.1f} | {fps:.2f} | {note} |"
        )

    lines.extend(
        [
            "",
            f"> Parallel `ThreadPoolExecutor` latency change vs. sequential: **{speedup_pct:+.1f}%**",
            "",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Benchmark Assistive AI Platform inference pipeline")
    parser.add_argument(
        "--image",
        type=Path,
        default=REPO_ROOT / "test_valid.jpg",
        help="Path to test image (default: ../test_valid.jpg)",
    )
    parser.add_argument("--runs", type=int, default=5, help="Measured iterations per stage")
    parser.add_argument(
        "--include-vlm",
        action="store_true",
        help="Also benchmark BLIP/VLM scene description (slower on CPU)",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Optional markdown file path to save the benchmark report",
    )
    args = parser.parse_args()

    report = run_benchmark(args.image, max(1, args.runs), args.include_vlm)
    print(report)

    if args.output:
        args.output.write_text(report, encoding="utf-8")
        print(f"Saved report to {args.output}")


if __name__ == "__main__":
    main()
