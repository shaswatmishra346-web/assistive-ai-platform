"""
WebSocket Endpoint for Real-time Assistive AI Processing
Handles real-time video frame processing with object detection, OCR, and scene description
Includes emergency override and offline mode support for safety-critical features
"""

import asyncio
import base64
import hashlib
import json
import logging
import os
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

import cv2
import numpy as np
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from pydantic import BaseModel, Field, field_validator

from ..core.auth import token_manager, verify_token
from ..core.config import get_settings
from ..core.geometry import format_detection
from ..core.validation import get_max_frame_size_base64, validate_base64_encoding
from ..services.object_detection_service import get_object_detection_service
from ..services.ocr_service import get_ocr_service
from ..services.vlm_service import get_vlm_service

router = APIRouter()

logger = logging.getLogger(__name__)

# Load settings for frame size validation
settings = get_settings()
MAX_FRAME_SIZE_BASE64 = get_max_frame_size_base64()

# WebSocket heartbeat settings
WS_HEARTBEAT_INTERVAL = settings.ws_heartbeat_interval  # seconds
WS_HEARTBEAT_TIMEOUT = WS_HEARTBEAT_INTERVAL * 5  # 5x interval for timeout (more tolerant for slow networks)

# Thread pool for CPU/GPU-bound inference tasks (prevents blocking event loop)
# Max workers = number of CPU cores or 4, whichever is smaller
INFERENCE_EXECUTOR = ThreadPoolExecutor(max_workers=min(4, os.cpu_count() or 4))

# Emergency override settings
EMERGENCY_DISTANCE_THRESHOLD = 1.0  # meters - objects closer trigger emergency
EMERGENCY_CLASSES = {"person", "car", "truck", "bus", "motorcycle", "bicycle", "stop sign", "traffic light", "fire hydrant"}
EMERGENCY_DEBOUNCE_SECONDS = 3.0  # Don't repeat same alert within this time
EMERGENCY_APPROACH_RATE = 0.5  # m/frame - rapidly approaching threshold

# Offline mode settings
MAX_CONSECUTIVE_FAILURES = 3  # Number of consecutive failures before offline mode


class FrameMessage(BaseModel):
    """WebSocket frame message with validation."""
    frame: str = Field(..., description="Base64 encoded JPEG image")
    timestamp: float | None = Field(None, description="Optional client timestamp")
    client_id: str | None = Field(None, description="Optional client identifier")
    force_describe: bool = Field(False, description="Force fresh VLM scene description")

    @field_validator("frame")
    @classmethod
    def validate_frame(cls, v: str) -> str:
        if not v:
            raise ValueError("Frame data cannot be empty")
        # Basic base64 validation
        validate_base64_encoding(v)
        # Check size
        if len(v) > MAX_FRAME_SIZE_BASE64:
            max_kb = settings.max_frame_size_bytes // 1024
            raise ValueError(f"Frame size exceeds maximum allowed ({max_kb}KB decoded)")
        return v


class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket, max_msg_size: int | None = None):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.debug("Failed to send message to client: %s", e)


manager = ConnectionManager()


@dataclass
class EmergencyState:
    """Track emergency alert state for debouncing."""
    last_alert_time: float = 0
    last_alert_key: str = ""  # e.g., "person_left_0.8"
    last_distances: dict = None  # label -> distance for approach detection

    def __post_init__(self):
        if self.last_distances is None:
            self.last_distances = {}


def compute_frame_hash(frame_b64: str) -> str:
    """Compute SHA256 hash of decoded frame bytes for deduplication.

    Hashes the raw image bytes, not the base64 string, to ensure
    identical images produce identical hashes regardless of encoding variations.
    """
    img_data = base64.b64decode(frame_b64)
    return hashlib.sha256(img_data).hexdigest()


def validate_frame_size(frame_b64: str) -> bool:
    """Validate frame size to prevent DoS attacks. Returns True if valid, False otherwise."""
    return len(frame_b64) <= MAX_FRAME_SIZE_BASE64


def check_emergency_conditions(detections: list, emergency_state: EmergencyState, image_width: int, image_height: int) -> list[dict]:
    """
    Check detections for emergency conditions.

    Returns list of emergency alerts to trigger.
    """
    alerts = []
    now = time.time()

    for det in detections:
        label = det.get("label", "").lower()
        distance = det.get("distance", float('inf'))
        direction = det.get("direction", "center")

        # Check 1: Close proximity to emergency classes
        if label in EMERGENCY_CLASSES and distance < EMERGENCY_DISTANCE_THRESHOLD:
            alert_key = f"{label}_{direction}_{distance:.1f}"
            if now - emergency_state.last_alert_time > EMERGENCY_DEBOUNCE_SECONDS or alert_key != emergency_state.last_alert_key:
                alerts.append({
                    "type": "proximity",
                    "label": label,
                    "distance": distance,
                    "direction": direction,
                    "message": f"Warning: {label} at {distance:.1f} meters, {direction}"
                })
                emergency_state.last_alert_time = now
                emergency_state.last_alert_key = alert_key

        # Check 2: Rapidly approaching object
        if label in emergency_state.last_distances:
            prev_distance = emergency_state.last_distances[label]
            approach_rate = prev_distance - distance  # positive = getting closer
            if approach_rate > EMERGENCY_APPROACH_RATE and distance < 3.0:
                alert_key = f"approaching_{label}_{direction}"
                if now - emergency_state.last_alert_time > EMERGENCY_DEBOUNCE_SECONDS or alert_key != emergency_state.last_alert_key:
                    alerts.append({
                        "type": "approaching",
                        "label": label,
                        "distance": distance,
                        "direction": direction,
                        "approach_rate": approach_rate,
                        "message": f"Alert: {label} approaching rapidly at {approach_rate:.1f}m/frame, {direction}"
                    })
                    emergency_state.last_alert_time = now
                    emergency_state.last_alert_key = alert_key

        # Update last distance for approach detection
        emergency_state.last_distances[label] = distance

    # Clean up old distance entries
    current_labels = {d.get("label", "").lower() for d in detections}
    emergency_state.last_distances = {k: v for k, v in emergency_state.last_distances.items() if k in current_labels}

    return alerts


def run_local_emergency_check(image: np.ndarray, detections: list, emergency_state: EmergencyState) -> list[dict]:
    """
    Run emergency detection locally (for offline mode).
    Uses the same logic but can be called without backend.
    """
    return check_emergency_conditions(detections, emergency_state, image.shape[1], image.shape[0])


def validate_image_content(img: np.ndarray, max_dim: int = 1920) -> tuple[bool, str]:
    """Validate decoded image is safe and within bounds."""
    if img is None:
        return False, "Invalid image format"

    h, w = img.shape[:2]

    # Dimension limits
    if w > max_dim or h > max_dim:
        return False, f"Image dimensions ({w}x{h}) exceed maximum {max_dim}px"

    if w < 32 or h < 32:
        return False, "Image too small (minimum 32x32)"

    # Aspect ratio sanity check (prevent extreme ratios from zip bombs)
    aspect = max(w, h) / min(w, h)
    if aspect > 10:
        return False, f"Extreme aspect ratio ({aspect:.1f}:1) - possible malicious image"

    # Check for degenerate images (all same color = possible attack)
    if img.std() < 1.0:
        return False, "Image appears to be solid color / degenerate"

    return True, ""


# Simple test WebSocket endpoint without auth
@router.websocket("/ws-test/{client_id}")
async def websocket_test_endpoint(
    websocket: WebSocket,
    client_id: str
):
    await websocket.accept()
    await websocket.send_text(json.dumps({"status": "connected", "client_id": client_id}))
    try:
        while True:
            data = await websocket.receive_text()
            await websocket.send_text(json.dumps({"echo": data}))
    except WebSocketDisconnect:
        pass


# Optional token dependency for WebSocket (allows development without auth)
async def get_optional_ws_user_id(
    websocket: WebSocket,
    token: str | None = Query(None)
) -> str:
    """Extract user ID from WebSocket query parameter token, or generate a temp one for dev."""
    if token:
        payload = verify_token(token)
        if payload and payload.get("type") == "access":
            user_id = payload.get("sub")
            if user_id and not token_manager.is_blacklisted(token):
                return user_id

    # Development fallback: generate a temporary token/user
    settings = get_settings()
    if settings.environment == "development":
        client_host = websocket.client.host if websocket.client else "unknown"
        return f"dev_user_{client_host}"

    await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Authentication required")
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")


async def websocket_endpoint(
    websocket: WebSocket,
    client_id: str,
    user_id: str = Depends(get_optional_ws_user_id)
):
    await manager.connect(websocket)
    logger.info(f"WebSocket connected for user: {user_id}")

    # Initialize services
    detection_service = get_object_detection_service()
    ocr_service = get_ocr_service()
    vlm_service = get_vlm_service()

    # Frame deduplication
    last_frame_hash: str | None = None

    # Heartbeat tracking
    last_pong_time = time.time()
    heartbeat_task: asyncio.Task | None = None

    # Emergency state tracking
    emergency_state = EmergencyState()

    # Offline mode tracking
    offline_mode = False
    consecutive_failures = 0

    # Performance metrics tracking (real FPS & latency sent to client)
    frame_latencies: list[float] = []
    last_response_time: float | None = None
    last_vlm_time: float = 0.0
    last_scene_description: str = ""
    last_vlm_source: str = "unknown"
    last_vlm_fallback: bool = False
    vlm_min_interval_sec = 2.0  # Throttle heavy VLM calls unless force_describe=True

    # Serialize WebSocket sends across heartbeat, processor, and receive loop
    send_lock = asyncio.Lock()

    async def safe_send_json(payload: dict):
        async with send_lock:
            await websocket.send_text(json.dumps(payload))

    async def heartbeat_sender():
        """Send periodic ping messages to keep connection alive."""
        try:
            while True:
                await asyncio.sleep(WS_HEARTBEAT_INTERVAL)
                try:
                    await safe_send_json({"type": "ping", "timestamp": time.time()})
                except Exception as e:
                    logger.debug(f"Heartbeat send failed: {e}")
                    break
        except asyncio.CancelledError:
            pass

    async def handle_pong(message: dict):
        """Handle pong response from client."""
        nonlocal last_pong_time
        if message.get("type") == "pong":
            last_pong_time = time.time()

    # Start heartbeat task
    heartbeat_task = asyncio.create_task(heartbeat_sender())

    # Backpressure handling: bounded frame queue
    # Max 5 frames queued to handle brief processing spikes without dropping frames
    frame_queue: asyncio.Queue = asyncio.Queue(maxsize=5)
    queue_full_count = 0

    async def frame_processor():
        """Background task to process frames from queue using thread pool."""
        nonlocal offline_mode, consecutive_failures
        nonlocal last_response_time, last_vlm_time
        nonlocal last_scene_description, last_vlm_source, last_vlm_fallback
        loop = asyncio.get_running_loop()

        while True:
            try:
                # Get frame from queue (waits if empty)
                frame_data = await frame_queue.get()
                if frame_data is None:  # Shutdown signal
                    frame_queue.task_done()
                    break

                try:
                    frame_b64, receive_time, force_describe = frame_data
                    process_start = time.perf_counter()

                    # Decode base64 image
                    try:
                        img_data = base64.b64decode(frame_b64)

                        max_frame_size = settings.max_frame_size_bytes
                        if len(img_data) > max_frame_size:
                            await safe_send_json({
                                "error": f"Decoded frame size exceeds maximum allowed ({max_frame_size} bytes)"
                            })
                            continue

                        nparr = np.frombuffer(img_data, np.uint8)
                        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                        if img is None:
                            await safe_send_json({"error": "Invalid image"})
                            continue

                        valid, msg = validate_image_content(img, settings.max_frame_dimension)
                        if not valid:
                            await safe_send_json({"error": f"Invalid image: {msg}"})
                            continue
                    except Exception as e:
                        await safe_send_json({"error": f"Could not process image: {e}"})
                        continue

                    # Initialize response containers
                    detections = []
                    ocr_results = []
                    scene_description = last_scene_description
                    vlm_source = last_vlm_source
                    vlm_fallback = last_vlm_fallback
                    processing_failed = False

                    image_height, image_width = img.shape[:2]

                    # Run object detection and OCR in parallel on INFERENCE_EXECUTOR
                    async def _run_detection():
                        return await loop.run_in_executor(
                            INFERENCE_EXECUTOR, detection_service.detect_objects, img
                        )

                    async def _run_ocr():
                        return await loop.run_in_executor(
                            INFERENCE_EXECUTOR, ocr_service.recognize_text, img
                        )

                    det_outcome, ocr_outcome = await asyncio.gather(
                        _run_detection(), _run_ocr(), return_exceptions=True
                    )

                    if isinstance(det_outcome, Exception):
                        logger.error(f"Detection failed: {det_outcome}")
                        processing_failed = True
                    else:
                        raw_detections = det_outcome.get('detections', [])
                        for det in raw_detections:
                            formatted = format_detection(det, image_width, image_height)
                            detections.append(formatted)

                    if isinstance(ocr_outcome, Exception):
                        logger.error(f"OCR failed: {ocr_outcome}")
                        processing_failed = True
                    else:
                        ocr_results = ocr_outcome

                    # Run VLM when forced, first frame, or after throttle interval
                    now_mono = time.monotonic()
                    should_run_vlm = (
                        force_describe
                        or not last_scene_description
                        or (now_mono - last_vlm_time) >= vlm_min_interval_sec
                    )

                    if should_run_vlm:
                        try:
                            vlm_result = await loop.run_in_executor(
                                INFERENCE_EXECUTOR, vlm_service.describe_scene, img, detections
                            )
                            scene_description = vlm_result.get("description", "")
                            vlm_source = vlm_result.get("source", "unknown")
                            vlm_fallback = vlm_result.get("fallback", False)
                            last_scene_description = scene_description
                            last_vlm_source = vlm_source
                            last_vlm_fallback = vlm_fallback
                            last_vlm_time = now_mono
                        except Exception as e:
                            logger.error(f"VLM failed: {e}")
                            scene_description = "Scene description temporarily unavailable"
                            vlm_source = "error"
                            vlm_fallback = True
                            processing_failed = True

                    # Check emergency conditions (works offline too)
                    emergency_alerts = check_emergency_conditions(
                        detections, emergency_state, image_width, image_height
                    )

                    # Track consecutive failures for offline mode detection
                    if processing_failed:
                        consecutive_failures += 1
                    else:
                        consecutive_failures = 0

                    # Detect offline mode (backend services failing)
                    was_offline = offline_mode
                    if consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                        offline_mode = True
                    elif consecutive_failures == 0:
                        offline_mode = False

                    # Notify client of mode change
                    if offline_mode != was_offline:
                        await safe_send_json({
                            "type": "mode_change",
                            "offline_mode": offline_mode,
                            "message": (
                                "Switched to offline mode - core safety features active"
                                if offline_mode
                                else "Back online - all features restored"
                            )
                        })

                    # Compute real latency and rolling FPS
                    latency_ms = (time.perf_counter() - process_start) * 1000.0
                    frame_latencies.append(latency_ms)
                    if len(frame_latencies) > 30:
                        frame_latencies.pop(0)
                    avg_latency_ms = sum(frame_latencies) / len(frame_latencies)

                    now_ts = time.perf_counter()
                    if last_response_time is not None and (now_ts - last_response_time) > 0:
                        instant_fps = 1.0 / (now_ts - last_response_time)
                        fps = min(60.0, instant_fps)
                    else:
                        fps = min(60.0, 1000.0 / avg_latency_ms) if avg_latency_ms > 0 else 0.0
                    last_response_time = now_ts

                    # Send back the combined results
                    result = {
                        "detections": detections,
                        "ocr_results": ocr_results,
                        "scene_description": scene_description,
                        "vlm_source": vlm_source,
                        "vlm_fallback": vlm_fallback,
                        "offline_mode": offline_mode,
                        "emergency_alerts": emergency_alerts,
                        "latency_ms": round(latency_ms, 1),
                        "fps": round(fps, 1),
                        "frame_width": image_width,
                        "frame_height": image_height,
                    }
                    await safe_send_json(result)
                finally:
                    frame_queue.task_done()

            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Frame processor error: {e}")

    # Start frame processor task
    processor_task = asyncio.create_task(frame_processor())

    try:
        while True:
            # Check for stale connection (no pong received within timeout)
            if time.time() - last_pong_time > WS_HEARTBEAT_TIMEOUT:
                logger.warning(f"WebSocket connection stale (no pong for {WS_HEARTBEAT_TIMEOUT}s), closing")
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Heartbeat timeout")
                break

            # Expect to receive JSON with a base64-encoded frame or pong
            try:
                data = await asyncio.wait_for(websocket.receive_text(), timeout=1.0)
            except TimeoutError:
                # No message received, continue loop to check heartbeat
                continue
            except WebSocketDisconnect:
                break

            try:
                message = json.loads(data)
            except json.JSONDecodeError:
                await safe_send_json({"error": "Invalid JSON"})
                continue

            if not isinstance(message, dict):
                await safe_send_json({"error": "Message must be a JSON object"})
                continue

            # Handle pong messages
            if message.get("type") == "pong":
                await handle_pong(message)
                continue

            # Handle frame messages
            try:
                frame_message = FrameMessage(**message)
                frame_b64 = frame_message.frame
                force_describe = frame_message.force_describe
            except ValueError as e:
                await safe_send_json({"error": str(e)})
                continue

            # Frame deduplication - skip if identical to last frame (unless force_describe is requested)
            frame_hash = compute_frame_hash(frame_b64)
            if not force_describe and frame_hash == last_frame_hash:
                continue
            last_frame_hash = frame_hash

            # Queue frame for processing (with backpressure)
            try:
                # Non-blocking put with timeout - drops frame if queue full
                await asyncio.wait_for(
                    frame_queue.put((frame_b64, time.time(), force_describe)),
                    timeout=0.1
                )
            except asyncio.TimeoutError:
                queue_full_count += 1
                if queue_full_count % 10 == 1:  # Log every 10th drop
                    logger.warning(f"Frame queue full, dropping frame (count: {queue_full_count})")
                await safe_send_json({
                    "type": "frame_dropped",
                    "reason": "Processing backlog - frame dropped"
                })
                continue

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
    finally:
        # Cleanup
        if heartbeat_task and not heartbeat_task.done():
            heartbeat_task.cancel()
            try:
                await asyncio.wait_for(heartbeat_task, timeout=1.0)
            except (TimeoutError, asyncio.CancelledError):
                pass

        # Stop frame processor safely without deadlocking on a full queue
        if 'processor_task' in locals() and processor_task and not processor_task.done():
            try:
                frame_queue.put_nowait(None)  # Shutdown signal
            except asyncio.QueueFull:
                processor_task.cancel()
            try:
                await asyncio.wait_for(processor_task, timeout=2.0)
            except (TimeoutError, asyncio.CancelledError):
                processor_task.cancel()

        manager.disconnect(websocket)


# Export for offline/frontend use
__all__ = ["EMERGENCY_CLASSES", "EMERGENCY_DISTANCE_THRESHOLD", "MAX_CONSECUTIVE_FAILURES", "EmergencyState", "check_emergency_conditions", "run_local_emergency_check"]