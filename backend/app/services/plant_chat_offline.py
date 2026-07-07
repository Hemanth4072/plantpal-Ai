"""
Offline plant-care answers when Ollama is not installed or not reachable.
Uses keyword routing + the same disease knowledge base as the vision pipeline.
"""

from app.ml.disease_info import INFO_DB


def offline_plant_reply(user_message: str) -> str:
    text = (user_message or "").strip().lower()
    if not text:
        return (
            "Ask me about watering, light, soil pH, humidity, or specific diseases like mildew, rust, or blight.\n\n"
            "_Offline mode: install [Ollama](https://ollama.com) and run `ollama run llama3` for a full local LLM._"
        )

    parts: list[str] = []

    def add(title: str, body: str) -> None:
        parts.append(f"**{title}**\n{body}")

    # Topic buckets
    if any(k in text for k in ("water", "watering", "irrigation", "dry", "overwater")):
        add(
            "Watering",
            "Water deeply but infrequently for most houseplants; empty saucers so roots do not sit wet. "
            "Use room-temperature water and adjust by season — many plants need less in winter. "
            "Check the top inch of soil and leaf turgor rather than a fixed calendar.",
        )
    if any(k in text for k in ("fertil", "nutrient", "npk", "feed", "yellow leaf")):
        add(
            "Fertilizer / nutrients",
            "Use a balanced or bloom-appropriate formula for the species. "
            "Under-feeding is safer than chronic over-feeding (salt burn). "
            "If leaves show interveinal yellowing on new growth, investigate iron and pH before dumping more NPK.",
        )
    if any(k in text for k in ("soil", "ph", "repot", "substrate", "medium")):
        add(
            "Soil & pH",
            "Match porosity to the plant: cacti need fast drainage; ferns prefer moisture retention. "
            "Test pH for edibles and acid-lovers (blueberries, azaleas). Lime raises pH; sulfur or peat lowers it.",
        )
    if any(k in text for k in ("light", "sun", "shade", "grow light", "window")):
        add(
            "Light",
            "Most foliage plants want bright indirect light. Scorched patches often mean too much direct sun; "
            "leggy growth usually means too little. Full-spectrum LED grow lights help in dark rooms.",
        )
    if any(k in text for k in ("humid", "humidity", "mist", "brown tips")):
        add(
            "Humidity",
            "Many tropicals like 45–60% relative humidity. Group plants, use pebble trays or a humidifier; "
            "misting is temporary. Brown leaf tips often pair with dry air or inconsistent watering.",
        )
    if any(k in text for k in ("pest", "aphid", "mite", "thrips", "whitefly", "insect")):
        add(
            "Pests",
            "Inspect undersides weekly. Rinse or insecticidal soap first; escalate to horticultural oils or "
            "biological controls per label. Quarantine new plants 10–14 days.",
        )

    disease_hits: list[str] = []
    keywords = {
        "powdery_mildew": ("mildew", "powdery", "white dust", "fungus leaf"),
        "leaf_spot": ("leaf spot", "spots on leaf", "septoria", "cercospora"),
        "rust": ("rust", "orange pustule", "urediniospores"),
        "blight": ("blight", "late blight", "early blight"),
        "bacterial_infection": ("bacterial", "angular spot", "ooze"),
        "nutrient_deficiency": ("deficiency", "chlorosis", "interveinal"),
        "healthy": ("healthy plant", "no disease", "preventive", "prevention general"),
    }
    for key, terms in keywords.items():
        if key == "healthy":
            continue
        if any(t in text for t in terms):
            disease_hits.append(key)

    for key in disease_hits[:3]:
        info = INFO_DB.get(key)
        if info:
            add(
                info["label"],
                f"{info['description']}\n\n**Prevention:** {info['prevention']}\n\n"
                f"**Organic options:** {info['organic_treatment']}\n\n**Chemical (label permitting):** {info['chemical_medicine']}",
            )

    if not parts:
        add(
            "General plant care",
            "Share symptoms (leaf photos help), plant species, and environment (light, watering rhythm). "
            "Meanwhile: improve airflow, avoid splashing foliage late in the day, and sanitize pruners between plants.\n\n"
            "For disease-specific text, try naming the issue (e.g. powdery mildew, rust, leaf spot).",
        )

    footer = (
        "\n\n---\n_Offline mode — Ollama was not reachable._ "
        "For a full local LLM assistant, install **Ollama** from https://ollama.com , then run `ollama pull llama3` and `ollama serve` (or `ollama run llama3`)."
    )
    return "\n\n".join(parts) + footer
