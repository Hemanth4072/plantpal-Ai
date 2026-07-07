from __future__ import annotations

import base64
import io
import json
from pathlib import Path
from threading import Lock
from typing import Any, Optional

import cv2
import numpy as np
import tensorflow as tf
from PIL import Image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.models import load_model

from app.config import get_settings
from app.ml.disease_info import disease_key_to_info

settings = get_settings()
_load_lock = Lock()
_model: Optional[tf.keras.Model] = None
_class_names: Optional[list[str]] = None


def _resolve_path(rel: str) -> Path:
    backend_root = Path(__file__).resolve().parents[2]
    p = Path(rel)
    if not p.is_absolute():
        p = backend_root / p
    return p


def _grad_cam_target_layer(model: tf.keras.Model) -> tf.keras.layers.Layer:
    """
    Trained graph flattens MobileNetV2 into top-level layers.
    Last high-res feature map is usually `out_relu` (7x7x1280).
    """
    for name in ("out_relu", "Conv_1_bn", "block_16_project_BN"):
        try:
            layer = model.get_layer(name)
            if layer.output.shape.rank == 4:
                return layer
        except (ValueError, AttributeError):
            continue
    for layer in reversed(model.layers):
        try:
            if layer.output.shape.rank == 4:
                return layer
        except Exception:
            continue
    raise ValueError("Could not find a 4D feature map for Grad-CAM.")


def load_classifier(force: bool = False) -> tuple[tf.keras.Model, list[str]]:
    global _model, _class_names
    with _load_lock:
        if _model is not None and _class_names is not None and not force:
            return _model, _class_names

        model_path = _resolve_path(settings.disease_model_path)
        labels_path = _resolve_path(settings.class_names_path)

        if not model_path.exists():
            raise FileNotFoundError(
                f"Trained model not found at {model_path}. "
                "Run from backend/: python -m app.ml.train_model --demo"
            )
        if not labels_path.exists():
            raise FileNotFoundError(f"Class names file missing at {labels_path}")

        _model = load_model(model_path, compile=False)
        with open(labels_path, encoding="utf-8") as f:
            payload = json.load(f)
        _class_names = list(payload.get("classes", []))
        if not _class_names:
            raise ValueError("class_names.json must contain a 'classes' list")
        return _model, _class_names


def make_grad_cam(
    model: tf.keras.Model,
    img_array: np.ndarray,
    class_idx: int,
) -> np.ndarray:
    """
    img_array: shape (1, H, W, 3) preprocessed with MobileNetV2 preprocess_input
    Returns uint8 heatmap BGR resized to original image dimensions.
    """
    conv_layer = _grad_cam_target_layer(model)

    grad_model = tf.keras.Model(
        inputs=model.inputs,
        outputs=[conv_layer.output, model.output],
    )

    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(img_array)
        loss = predictions[:, class_idx]

    grads = tape.gradient(loss, conv_outputs)
    if grads is None:
        raise RuntimeError("Gradients were None; cannot build Grad-CAM heatmap.")

    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    conv_outputs = conv_outputs[0]
    heatmap = tf.reduce_sum(tf.multiply(pooled_grads, conv_outputs), axis=-1)
    heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-8)
    heatmap_np = heatmap.numpy()
    heatmap_np = np.uint8(255 * heatmap_np)
    heatmap_np = cv2.applyColorMap(heatmap_np, cv2.COLORMAP_JET)
    heatmap_np = cv2.resize(heatmap_np, (img_array.shape[2], img_array.shape[1]))
    return heatmap_np


def overlay_heatmap(original_rgb: np.ndarray, heatmap_bgr: np.ndarray, alpha: float = 0.45) -> np.ndarray:
    base = cv2.cvtColor(original_rgb.astype(np.uint8), cv2.COLOR_RGB2BGR)
    blended = cv2.addWeighted(base, 1 - alpha, heatmap_bgr, alpha, 0)
    out = cv2.cvtColor(blended, cv2.COLOR_BGR2RGB)
    return out


def predict_image_bytes(
    content: bytes,
    save_highlight_path: Optional[Path] = None,
) -> dict[str, Any]:
    model, class_names = load_classifier()
    image = Image.open(io.BytesIO(content)).convert("RGB")
    image = image.resize((224, 224))
    rgb = np.asarray(image, dtype=np.float32)
    batch = np.expand_dims(rgb, axis=0)
    batch_pre = preprocess_input(batch.copy())

    preds = model.predict(batch_pre, verbose=0)[0]
    idx = int(np.argmax(preds))
    confidence = float(preds[idx]) * 100.0
    key = class_names[idx] if idx < len(class_names) else class_names[0]
    info = disease_key_to_info(key)

    highlight_b64: Optional[str] = None
    try:
        hm = make_grad_cam(model, batch_pre, idx)
        overlay = overlay_heatmap(rgb, hm)
        if save_highlight_path is not None:
            save_highlight_path.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray(overlay).save(save_highlight_path, format="JPEG", quality=92)
        buf = io.BytesIO()
        Image.fromarray(overlay).save(buf, format="JPEG", quality=88)
        highlight_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    except Exception:
        highlight_b64 = None

    return {
        "disease_key": info["key"],
        "disease_label": info["label"],
        "confidence": round(confidence, 2),
        "description": info["description"],
        "causes": info["causes"],
        "prevention": info["prevention"],
        "organic_treatment": info["organic_treatment"],
        "chemical_medicine": info["chemical_medicine"],
        "fertilizer": info["fertilizer"],
        "medicine": info["chemical_medicine"],
        "highlight_b64": highlight_b64,
    }


def predict_from_path(path: Path) -> dict[str, Any]:
    return predict_image_bytes(path.read_bytes(), save_highlight_path=None)
