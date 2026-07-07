# Plant Pal AI

**Plant Pal AI – Intelligent Plant Health Monitoring and Care Recommendation System**

Production-style monorepo with a React (JSX + Tailwind + Framer Motion) frontend, FastAPI + SQLAlchemy backend, TensorFlow MobileNetV2 transfer learning for leaf disease classification, and Ollama (`llama3`) for a private chat assistant.

## Features

- **JWT auth** (`/auth/register`, `/auth/login`, `/auth/me`)
- **Disease vision API** — `POST /predict-disease` (multipart image, optional `plant_id`)
- **Ollama chat** — `POST /chat` (falls back to offline plant-care answers if Ollama is not running)
- **Uploads** — `POST /upload`
- **Dashboard** — `GET /dashboard` (plants, charts data, notifications, recommendations)
- **Plants CRUD** — `/plants` (+ care logs)
- **History** — `GET /history/diseases`
- **Notifications** — `/notifications`

## Prerequisites

- **Python** 3.10–3.12 (TensorFlow 2.16 wheels are widely available on these versions)
- **Node.js** 18+ and npm
- **Ollama** (optional) with **`llama3`** for full LLM chat — otherwise the app uses offline answers

## Quick start

### 1. Backend

```bash
cd plant-pal-ai/backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env   # or cp on Unix; edit SECRET_KEY
```

Train a **local** MobileNetV2 model (generates synthetic demo images — swap in real leaf data under `data/raw/<class>/` when ready):

```bash
python -m app.ml.train_model --demo
```

Run API (default [http://localhost:8000](http://localhost:8000)):

```bash
uvicorn app.main:app --reload
```

### 2. Ollama (optional — full LLM chat)

Download and install **[Ollama](https://ollama.com/download)** for Windows, then in a terminal:

```bash
ollama pull llama3
ollama run llama3
```

If Ollama is **not** installed, the **Chat** page still works using built-in **offline** plant-care answers (keyword + knowledge base); you will see a short note at the bottom of each reply.

### 3. Frontend

```bash
cd plant-pal-ai/frontend
npm install
copy .env.example .env   # optional; REACT_APP_API_URL=http://localhost:8000
npm start
```

Open [http://localhost:3000](http://localhost:3000), register, add plants on the dashboard, run a disease scan, and use the assistant.

## ML layout

- `backend/app/ml/train_model.py` — demo data + MobileNetV2 fine-tuning + checkpoint export
- `backend/app/ml/predict.py` — load `.keras` model, softmax + Grad-CAM–style heatmap overlay
- `backend/app/ml/disease_info.py` — copy for descriptions, treatments, fertilizer guidance
- `backend/app/ml/dataset_loader.py` — folder iterator / helpers for real datasets

Class labels (folder names):

`healthy`, `powdery_mildew`, `leaf_spot`, `rust`, `blight`, `bacterial_infection`, `nutrient_deficiency`

## API contract (predict)

`POST /predict-disease` returns JSON including:

- `disease`, `confidence` (0–100), `description`, `medicine`, `prevention`, plus causes, organic/chemical/fertilizer fields and optional `highlight_image_url`.

## Project structure

```
plant-pal-ai/
  backend/app/
    api/          # routers
    database/
    ml/
    models/
    schemas/
    services/
    utils/
  frontend/src/
    components/
    hooks/
    layouts/
    pages/
    services/
```

## Notes

- SQLite file `plant_pal.db` is created beside `backend/` on first run.
- Uploaded images and heatmaps are stored under `backend/uploads/` and served at `/static/uploads/`.
- Replace the demo training images with your own dataset for meaningful accuracy; the demo run is for **end-to-end wiring**, not agronomic validation.

## License

Use and modify freely for academic or commercial projects; verify agronomy and pesticide guidance with local regulations and experts.
