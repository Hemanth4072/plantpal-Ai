"""
Train a MobileNetV2 transfer-learning classifier for plant disease categories.

Usage (from backend/ directory):
  python -m app.ml.train_model --demo
  python -m app.ml.train_model --data-dir ./data/raw

Expected folder layout with --data-dir:
  data/raw/<class_name>/*.jpg
class names must match disease_info.STANDARD_CLASSES keys.
"""

from __future__ import annotations

import argparse
import json
import os
import random
from pathlib import Path

from sklearn.model_selection import train_test_split
from tensorflow.keras import Model
from tensorflow.keras.applications.mobilenet_v2 import MobileNetV2, preprocess_input
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from tensorflow.keras.layers import Dense, Dropout, GlobalAveragePooling2D
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.preprocessing.image import ImageDataGenerator

from app.ml.disease_info import STANDARD_CLASSES

IMG_SIZE = (224, 224)
BATCH = 16


def ensure_dirs(artifact_dir: Path, data_root: Path) -> None:
    artifact_dir.mkdir(parents=True, exist_ok=True)
    data_root.mkdir(parents=True, exist_ok=True)


def generate_demo_dataset(data_root: Path, images_per_class: int = 24) -> None:
    """Create simple colored geometric images per class for quick local smoke training."""
    rng = random.Random(42)
    colors = {
        "healthy": [(34, 139, 34), (50, 205, 50)],
        "powdery_mildew": [(240, 248, 255), (220, 220, 230)],
        "leaf_spot": [(50, 40, 20), (139, 90, 43)],
        "rust": [(160, 82, 45), (120, 40, 10)],
        "blight": [(34, 24, 10), (80, 60, 20)],
        "bacterial_infection": [(30, 120,80), (40, 100, 90)],
        "nutrient_deficiency": [(200, 220, 100), (230, 240, 140)],
    }
    for cls in STANDARD_CLASSES:
        folder = data_root / cls
        folder.mkdir(parents=True, exist_ok=True)
        palette = colors.get(cls, [(100, 120, 80), (90, 140, 90)])
        for idx in range(images_per_class):
            img = Image.new("RGB", IMG_SIZE, palette[0])
            drw = ImageDraw.Draw(img)
            for _ in range(rng.randint(6, 18)):
                x0, y0 = rng.randint(0, IMG_SIZE[0]), rng.randint(0, IMG_SIZE[1])
                x1, y1 = rng.randint(0, IMG_SIZE[0]), rng.randint(0, IMG_SIZE[1])
                drw.line((x0, y0, x1, y1), fill=palette[1], width=rng.randint(1, 4))
            blob = (
                rng.randint(20, 120),
                rng.randint(20, 120),
                rng.randint(140, 210),
                rng.randint(140, 210),
            )
            drw.ellipse(blob, outline=palette[1], width=3)
            img.save(folder / f"{cls}_{idx:03d}.jpg", quality=90)


def load_images_from_folder(data_root: Path) -> tuple[np.ndarray, np.ndarray]:
    xs: list[np.ndarray] = []
    ys: list[int] = []
    class_to_idx = {c: i for i, c in enumerate(STANDARD_CLASSES)}
    for cls in STANDARD_CLASSES:
        folder = data_root / cls
        if not folder.exists():
            continue
        label = class_to_idx[cls]
        for p in sorted(folder.glob("*.jpg")) + sorted(folder.glob("*.jpeg")) + sorted(folder.glob("*.png")):
            with Image.open(p).convert("RGB") as im:
                im = im.resize(IMG_SIZE)
                xs.append(np.asarray(im, dtype=np.float32))
                ys.append(label)
    if not xs:
        raise RuntimeError(f"No images found under {data_root}. Run with --demo or add images per class.")
    x = np.stack(xs, axis=0)
    y = np.array(ys, dtype=np.int32)
    return x, y


def build_model(num_classes: int) -> Model:
    base = MobileNetV2(include_top=False, weights="imagenet", input_shape=(*IMG_SIZE, 3))
    base.trainable = False
    x = GlobalAveragePooling2D(name="gap_pool")(base.output)
    x = Dropout(0.3)(x)
    outputs = Dense(num_classes, activation="softmax", name="preds")(x)
    model = Model(inputs=base.input, outputs=outputs, name="plant_disease_mobilenetv2")
    model.compile(
        optimizer=Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model


def train(
    data_root: Path,
    artifact_dir: Path,
    epochs: int = 12,
    fine_tune_epochs: int = 6,
    use_augmentation: bool = True,
) -> None:
    class_names_path = artifact_dir / "class_names.json"
    model_path = artifact_dir / "plant_disease_model.keras"

    x, y = load_images_from_folder(data_root)
    x_train, x_val, y_train, y_val = train_test_split(x, y, test_size=0.15, stratify=y, random_state=42)

    x_train = preprocess_input(x_train)
    x_val = preprocess_input(x_val)

    model = build_model(num_classes=len(STANDARD_CLASSES))

    callbacks = [
        EarlyStopping(monitor="val_accuracy", patience=5, restore_best_weights=True),
        ModelCheckpoint(filepath=str(model_path), monitor="val_accuracy", save_best_only=True),
    ]

    if use_augmentation:
        datagen = ImageDataGenerator(
            rotation_range=18,
            width_shift_range=0.1,
            height_shift_range=0.1,
            zoom_range=0.12,
            horizontal_flip=True,
            brightness_range=[0.85, 1.15],
        )
        train_gen = datagen.flow(x_train, y_train, batch_size=BATCH)
        steps = max(1, len(x_train) // BATCH)
        model.fit(
            train_gen,
            steps_per_epoch=steps,
            validation_data=(x_val, y_val),
            epochs=epochs,
            callbacks=callbacks,
            verbose=1,
        )
    else:
        model.fit(
            x_train,
            y_train,
            batch_size=BATCH,
            validation_data=(x_val, y_val),
            epochs=epochs,
            callbacks=callbacks,
            verbose=1,
        )

    # Fine-tune top of the flattened graph (MobileNet layers are inline, not nested)
    for lay in model.layers:
        lay.trainable = False
    for lay in model.layers[-30:]:
        lay.trainable = True
    model.compile(
        optimizer=Adam(learning_rate=1e-5),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks_ft = [
        EarlyStopping(monitor="val_accuracy", patience=4, restore_best_weights=True),
        ModelCheckpoint(filepath=str(model_path), monitor="val_accuracy", save_best_only=True),
    ]
    if use_augmentation:
        datagen = ImageDataGenerator(
            rotation_range=12,
            width_shift_range=0.08,
            height_shift_range=0.08,
            zoom_range=0.1,
            horizontal_flip=True,
        )
        train_gen = datagen.flow(x_train, y_train, batch_size=BATCH)
        steps = max(1, len(x_train) // BATCH)
        model.fit(
            train_gen,
            steps_per_epoch=steps,
            validation_data=(x_val, y_val),
            epochs=fine_tune_epochs,
            callbacks=callbacks_ft,
            verbose=1,
        )
    else:
        model.fit(
            x_train,
            y_train,
            batch_size=BATCH,
            validation_data=(x_val, y_val),
            epochs=fine_tune_epochs,
            callbacks=callbacks_ft,
            verbose=1,
        )

    model.save(model_path)
    with open(class_names_path, "w", encoding="utf-8") as f:
        json.dump({"classes": STANDARD_CLASSES}, f, indent=2)
    print(f"Saved model to {model_path} and labels to {class_names_path}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo", action="store_true", help="Generate synthetic images and train")
    parser.add_argument("--data-dir", type=str, default="data/raw", help="Dataset root with class folders")
    parser.add_argument("--artifacts", type=str, default="app/ml/artifacts", help="Where to store model")
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--fine-epochs", type=int, default=6)
    parser.add_argument("--no-aug", action="store_true")
    args = parser.parse_args()

    backend_root = Path(__file__).resolve().parents[2]
    os.chdir(backend_root)

    artifact_dir = Path(args.artifacts)
    data_root = Path(args.data_dir)
    ensure_dirs(artifact_dir, data_root)

    if args.demo:
        print("Generating demo dataset...")
        generate_demo_dataset(data_root)

    train(
        data_root=data_root,
        artifact_dir=artifact_dir,
        epochs=args.epochs,
        fine_tune_epochs=args.fine_epochs,
        use_augmentation=not args.no_aug,
    )


if __name__ == "__main__":
    main()
