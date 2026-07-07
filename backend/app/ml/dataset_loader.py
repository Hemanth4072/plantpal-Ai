"""
Utilities for loading image classification datasets from folder structures.

Expected layout (same as training):

    data_root/
      healthy/
        *.jpg
      powdery_mildew/
        ...

Use with train_model.load_images_from_folder or Keras ImageDataGenerator.
"""

from __future__ import annotations

from pathlib import Path
from typing import Iterator, Tuple

import numpy as np
from PIL import Image
from tensorflow.keras.preprocessing.image import ImageDataGenerator

from app.ml.disease_info import STANDARD_CLASSES

IMG_SIZE = (224, 224)


def iter_image_paths(data_root: Path) -> Iterator[Tuple[Path, str]]:
    data_root = Path(data_root)
    for cls in STANDARD_CLASSES:
        folder = data_root / cls
        if not folder.is_dir():
            continue
        for pat in ("*.jpg", "*.jpeg", "*.png", "*.webp"):
            for p in folder.glob(pat):
                yield p, cls


def load_numpy_batch(data_root: Path, limit_per_class: int | None = None) -> tuple[np.ndarray, np.ndarray]:
    """Load a finite set of images as float32 RGB arrays and integer labels."""
    xs: list[np.ndarray] = []
    ys: list[int] = []
    idx_map = {c: i for i, c in enumerate(STANDARD_CLASSES)}
    counts = {c: 0 for c in STANDARD_CLASSES}
    for path, cls in iter_image_paths(data_root):
        if limit_per_class is not None and counts[cls] >= limit_per_class:
            continue
        with Image.open(path).convert("RGB") as im:
            im = im.resize(IMG_SIZE)
            xs.append(np.asarray(im, dtype=np.float32))
            ys.append(idx_map[cls])
            counts[cls] += 1
    if not xs:
        raise FileNotFoundError(f"No images found under {data_root}")
    return np.stack(xs), np.array(ys, dtype=np.int32)


def make_validation_generator(data_root: Path, batch_size: int = 16):
    """ImageDataGenerator flowing from directory (requires class subfolders)."""
    datagen = ImageDataGenerator()
    return datagen.flow_from_directory(
        str(data_root),
        target_size=IMG_SIZE,
        batch_size=batch_size,
        class_mode="categorical",
        shuffle=False,
    )
