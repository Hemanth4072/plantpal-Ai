const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const INFO_DB: Record<string, {
  label: string;
  description: string;
  prevention: string;
  organic_treatment: string;
  chemical_medicine: string;
}> = {
  powdery_mildew: {
    label: "Powdery Mildew",
    description:
      "A fungal disease that shows as white to gray powdery patches on leaf surfaces. Common in humid, crowded plantings with poor airflow.",
    prevention:
      "Increase spacing, prune for airflow, water at soil level, remove heavily infected leaves, and avoid overhead night watering.",
    organic_treatment:
      "Neem oil or potassium bicarbonate sprays; milk-water dilutions; sulfur-based organic fungicides per label instructions.",
    chemical_medicine:
      "Systemic or contact fungicides containing myclobutanil, propiconazole, or tebuconazole where permitted.",
  },
  leaf_spot: {
    label: "Leaf Spot",
    description:
      "Dark, yellow-ringed, or water-soaked spots on foliage from fungal or bacterial pathogens.",
    prevention:
      "Sanitize pruners, mulch to reduce splash, avoid wetting foliage, rotate crops, and remove fallen debris.",
    organic_treatment: "Copper-based organic sprays, compost teas, and Bacillus-based biofungicides.",
    chemical_medicine: "Chlorothalonil, azoxystrobin, or copper hydroxide formulations per crop label.",
  },
  rust: {
    label: "Rust",
    description: "Rust-colored pustules, often on leaf undersides, releasing spores.",
    prevention:
      "Plant resistant varieties, avoid overhead irrigation, remove infected leaves early, and improve air circulation.",
    organic_treatment: "Sulfur sprays, neem oil rotations, and strict sanitation of fallen tissue.",
    chemical_medicine: "Triazole or strobilurin fungicides where labeled; rotate modes of action.",
  },
  blight: {
    label: "Blight",
    description:
      "Rapid browning, wilting, or necrosis of leaves and stems.",
    prevention:
      "Use certified seed, stake plants for airflow, avoid working wet plants, sanitize supports, and rotate beds.",
    organic_treatment: "Copper sprays during early season; biofungicides; remove and destroy infected material.",
    chemical_medicine: "Chlorothalonil, mancozeb, or labeled systemic fungicides.",
  },
  bacterial_infection: {
    label: "Bacterial Infection",
    description:
      "Angular leaf spots, water-soaking, wilting, or slimy decay symptoms.",
    prevention: "Dry foliage, disinfect tools between plants, avoid crowding, manage irrigation timing.",
    organic_treatment: "Copper sprays judiciously; remove infected tissue; improve ventilation.",
    chemical_medicine: "Antibacterial options are limited — copper remains common; follow labels.",
  },
  nutrient_deficiency: {
    label: "Nutrient Deficiency",
    description:
      "Chlorosis, interveinal yellowing, stunting, or marginal burn patterns suggesting nutrient shortfalls.",
    prevention:
      "Test soil, match pH to plant needs, use balanced feeds, repot on schedule, avoid chronic overwatering.",
    organic_treatment: "Compost, worm castings, fish emulsion, kelp, and chelated iron foliar feeds.",
    chemical_medicine: "Typically not applicable — address nutrition with fertilizers and pH correction.",
  },
};

function offlinePlantReply(userMessage: string): string {
  const text = (userMessage || "").trim().toLowerCase();
  if (!text) {
    return "Ask me about watering, light, soil pH, humidity, or specific diseases like mildew, rust, or blight.";
  }

  const parts: string[] = [];

  const add = (title: string, body: string) => {
    parts.push(`**${title}**\n${body}`);
  };

  if (/(water|watering|irrigation|dry|overwater)/.test(text)) {
    add(
      "Watering",
      "Water deeply but infrequently for most houseplants; empty saucers so roots do not sit wet. Use room-temperature water and adjust by season — many plants need less in winter. Check the top inch of soil and leaf turgor rather than a fixed calendar."
    );
  }
  if (/(fertil|nutrient|npk|feed|yellow leaf)/.test(text)) {
    add(
      "Fertilizer / nutrients",
      "Use a balanced or bloom-appropriate formula for the species. Under-feeding is safer than chronic over-feeding (salt burn). If leaves show interveinal yellowing on new growth, investigate iron and pH before dumping more NPK."
    );
  }
  if (/(soil|ph|repot|substrate|medium)/.test(text)) {
    add(
      "Soil & pH",
      "Match porosity to the plant: cacti need fast drainage; ferns prefer moisture retention. Test pH for edibles and acid-lovers (blueberries, azaleas). Lime raises pH; sulfur or peat lowers it."
    );
  }
  if (/(light|sun|shade|grow light|window)/.test(text)) {
    add(
      "Light",
      "Most foliage plants want bright indirect light. Scorched patches often mean too much direct sun; leggy growth usually means too little. Full-spectrum LED grow lights help in dark rooms."
    );
  }
  if (/(humid|humidity|mist|brown tips)/.test(text)) {
    add(
      "Humidity",
      "Many tropicals like 45–60% relative humidity. Group plants, use pebble trays or a humidifier; misting is temporary. Brown leaf tips often pair with dry air or inconsistent watering."
    );
  }
  if (/(pest|aphid|mite|thrips|whitefly|insect)/.test(text)) {
    add(
      "Pests",
      "Inspect undersides weekly. Rinse or insecticidal soap first; escalate to horticultural oils or biological controls per label. Quarantine new plants 10–14 days."
    );
  }

  const diseaseKeywords: Record<string, string[]> = {
    powdery_mildew: ["mildew", "powdery", "white dust", "fungus leaf"],
    leaf_spot: ["leaf spot", "spots on leaf", "septoria", "cercospora"],
    rust: ["rust", "orange pustule"],
    blight: ["blight", "late blight", "early blight"],
    bacterial_infection: ["bacterial", "angular spot", "ooze"],
    nutrient_deficiency: ["deficiency", "chlorosis", "interveinal"],
  };

  const diseaseHits: string[] = [];
  for (const [key, terms] of Object.entries(diseaseKeywords)) {
    if (terms.some((t) => text.includes(t))) {
      diseaseHits.push(key);
    }
  }

  for (const key of diseaseHits.slice(0, 3)) {
    const info = INFO_DB[key];
    if (info) {
      add(
        info.label,
        `${info.description}\n\n**Prevention:** ${info.prevention}\n\n**Organic options:** ${info.organic_treatment}\n\n**Chemical (label permitting):** ${info.chemical_medicine}`
      );
    }
  }

  if (parts.length === 0) {
    add(
      "General plant care",
      "Share symptoms (leaf photos help), plant species, and environment (light, watering rhythm). Meanwhile: improve airflow, avoid splashing foliage late in the day, and sanitize pruners between plants.\n\nFor disease-specific text, try naming the issue (e.g. powdery mildew, rust, leaf spot)."
    );
  }

  return parts.join("\n\n");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const reply = offlinePlantReply(message);

    return new Response(
      JSON.stringify({ reply }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Chat failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
