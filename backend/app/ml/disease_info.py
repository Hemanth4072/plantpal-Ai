STANDARD_CLASSES = [
    "healthy",
    "powdery_mildew",
    "leaf_spot",
    "rust",
    "blight",
    "bacterial_infection",
    "nutrient_deficiency",
]

INFO_DB = {
    "healthy": {
        "label": "Healthy",
        "description": (
            "The leaf appears broadly healthy with no strong signs of infection. "
            "Continue monitoring and maintain consistent watering, light, and nutrition."
        ),
        "causes": "N/A — no disease pattern confidently detected.",
        "prevention": (
            "Keep leaves dry when possible, ensure good airflow, avoid overwatering, "
            "and inspect plants weekly for early stress signals."
        ),
        "organic_treatment": "No treatment needed; maintain routine organic feeding and compost teas if desired.",
        "chemical_medicine": "None recommended unless symptoms change.",
        "fertilizer": (
            "Balanced slow-release fertilizer (e.g., 10-10-10 organic blend) during growth; "
            "reduce in dormancy. Match NPK to plant species."
        ),
    },
    "powdery_mildew": {
        "label": "Powdery Mildew",
        "description": (
            "A fungal disease that shows as white to gray powdery patches on leaf surfaces. "
            "Common in humid, crowded plantings with poor airflow."
        ),
        "causes": "Fungi in the order Erysiphales; favored by high humidity, moderate temps, poor circulation.",
        "prevention": (
            "Increase spacing, prune for airflow, water at soil level, remove heavily infected leaves, "
            "and avoid overhead night watering."
        ),
        "organic_treatment": (
            "Neem oil or potassium bicarbonate sprays; milk-water dilutions; sulfur-based organic fungicides "
            "per label instructions."
        ),
        "chemical_medicine": (
            "Systemic or contact fungicides containing myclobutanil, propiconazole, or tebuconazole "
            "where permitted — always follow label rates and safety."
        ),
        "fertilizer": "Light feeding after recovery; avoid excess nitrogen which promotes lush susceptible growth.",
    },
    "leaf_spot": {
        "label": "Leaf Spot",
        "description": (
            "Dark, yellow-ringed, or water-soaked spots on foliage from fungal or bacterial pathogens. "
            "Can coalesce and defoliate leaves if severe."
        ),
        "causes": "Various fungi (e.g., Septoria, Cercospora) or bacteria; spread by splashing water and tools.",
        "prevention": (
            "Sanitize pruners, mulch to reduce splash, avoid wetting foliage, rotate crops in vegetable beds, "
            "and remove fallen debris."
        ),
        "organic_treatment": (
            "Copper-based organic sprays, compost teas, and Bacillus-based biofungicides where appropriate."
        ),
        "chemical_medicine": (
            "Chlorothalonil, azoxystrobin, or copper hydroxide formulations per crop label and local regulations."
        ),
        "fertilizer": (
            "Balanced micronutrient focus after defoliation risk passes; ensure potassium adequacy for leaf resilience."
        ),
    },
    "rust": {
        "label": "Rust",
        "description": (
            "Rust-colored pustules, often on leaf undersides, releasing spores. Common on roses, beans, and ornamentals."
        ),
        "causes": "Rust fungi (Puccinia and relatives); spores spread by wind and splash.",
        "prevention": (
            "Plant resistant varieties, avoid overhead irrigation, remove infected leaves early, "
            "and improve air circulation."
        ),
        "organic_treatment": "Sulfur sprays, neem oil rotations, and strict sanitation of fallen tissue.",
        "chemical_medicine": (
            "Triazole or strobilurin fungicides where labeled; rotate modes of action to reduce resistance."
        ),
        "fertilizer": "Avoid excess nitrogen; maintain moderate phosphorus/potassium for hardy growth.",
    },
    "blight": {
        "label": "Blight",
        "description": (
            "Rapid browning, wilting, or necrosis of leaves and stems — often associated with Phytophthora, "
            "Alternaria, or bacterial pathogens depending on host."
        ),
        "causes": "Moist, cool/warm wet periods; infected seed, soil splash; bacterial ooze in humid conditions.",
        "prevention": (
            "Use certified seed, stake plants for airflow, avoid working wet plants, "
            "sanitize supports, and rotate beds."
        ),
        "organic_treatment": (
            "Copper sprays during early season; biofungicides; remove and destroy infected material promptly."
        ),
        "chemical_medicine": (
            "Chlorothalonil, mancozeb, or labeled systemic fungicides for the specific crop and pathogen."
        ),
        "fertilizer": "Stabilize nutrition — avoid erratic watering that induces stress-driven infections.",
    },
    "bacterial_infection": {
        "label": "Bacterial Infection",
        "description": (
            "Angular leaf spots, water-soaking, wilting, or slimy decay symptoms that may spread quickly under warmth and moisture."
        ),
        "causes": "Bacteria such as Pseudomonas or Xanthomonas; spread via tools, hands, and splashing water.",
        "prevention": "Dry foliage, disinfect tools between plants, avoid crowding, manage irrigation timing.",
        "organic_treatment": "Copper sprays judiciously; remove infected tissue; improve ventilation.",
        "chemical_medicine": "Antibacterial options are limited for many ornamentals — copper remains common; follow labels.",
        "fertilizer": "Ensure complete nutrition; calcium/magnesium balance can help tissue integrity in some species.",
    },
    "nutrient_deficiency": {
        "label": "Nutrient Deficiency",
        "description": (
            "Chlorosis, interveinal yellowing, stunting, or marginal burn patterns that suggest macronutrient "
            "or micronutrient shortfalls rather than a classic pathogen."
        ),
        "causes": (
            "Inadequate fertilization, high pH locking iron, overwatering leaching nutrients, "
            "or poor root health reducing uptake."
        ),
        "prevention": (
            "Test soil, match pH to plant needs, use balanced feeds, repot on schedule, and avoid chronic overwatering."
        ),
        "organic_treatment": (
            "Compost, worm castings, fish emulsion, kelp, and chelated iron foliar feeds if iron deficiency is suspected."
        ),
        "chemical_medicine": "Typically not applicable — address nutrition with fertilizers and pH correction.",
        "fertilizer": (
            "Targeted NPK + micronutrient blend after identifying the limiting element; iron chelate for high-pH chlorosis."
        ),
    },
}


def disease_key_to_info(predicted_key: str) -> dict:
    key = predicted_key.lower().replace(" ", "_")
    if key not in INFO_DB:
        key = "healthy"
    row = INFO_DB[key].copy()
    row["key"] = key
    return row


def get_class_names() -> list[str]:
    return list(STANDARD_CLASSES)
