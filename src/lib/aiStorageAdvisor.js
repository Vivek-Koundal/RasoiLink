/**
 * AI Storage & Handling Advisor
 * Uses LLM if VITE_LLM_API_KEY is configured, otherwise applies a deterministic
 * Food Safety Knowledge Base compliant with FSSAI & MoFPI safe redistribution standards.
 */

export async function getAIStorageAdvice({ foodName, category, quantityKg, shelfLifeHours }) {
  const apiKey = import.meta.env.VITE_LLM_API_KEY;

  if (apiKey) {
    try {
      const prompt = `You are an expert Food Safety and Cold-Chain Logistics Specialist for the Ministry of Food Processing Industries (MoFPI).
Given the following surplus food donation:
- Food Name: ${foodName}
- Category: ${category}
- Quantity: ${quantityKg} kg
- Remaining Shelf-Life: ${shelfLifeHours} hours

Provide clear, professional guidelines in valid JSON with these 3 keys:
1. "preferredStorageType": string (e.g. "Cold Storage (2°C - 4°C)", "Insulated Thermal Hot Box (>60°C)", "Airtight Dry Pantry (18°C - 22°C)")
2. "safeTransitWindow": string (maximum safe transport duration without chilling/reheating)
3. "spoilagePreventionTip": string (specific actionable FSSAI-compliant tip)
4. "criticalHACCPNote": string (hazard control note for NGOs during redistribution)

Return JSON ONLY. No markdown wrapper, no extra text.`;

      const endpoint = import.meta.env.VITE_LLM_API_URL || 
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(cleaned);
          return {
            source: 'gemini-ai',
            preferredStorageType: parsed.preferredStorageType,
            safeTransitWindow: parsed.safeTransitWindow,
            spoilagePreventionTip: parsed.spoilagePreventionTip,
            criticalHACCPNote: parsed.criticalHACCPNote || "Check organoleptic quality (smell/taste) prior to community distribution."
          };
        }
      }
    } catch (e) {
      console.warn("LLM API call failed or timed out, using deterministic Food Safety Engine:", e);
    }
  }

  // Built-in Deterministic Food Safety Engine (MoFPI & FSSAI Aligned)
  return getDeterministicAdvice(foodName, category, shelfLifeHours);
}

function getDeterministicAdvice(foodName, category, shelfLifeHours) {
  const lower = (foodName || '').toLowerCase();

  // Cooked Gravies, Curries, Rice, Dal
  if (
    category === 'Cooked Meal' ||
    lower.includes('dal') ||
    lower.includes('curry') ||
    lower.includes('paneer') ||
    lower.includes('rice') ||
    lower.includes('khichdi') ||
    lower.includes('biryani')
  ) {
    return {
      source: 'expert-rules',
      preferredStorageType: 'Thermal Hot Holding Container (>60°C) OR Rapid Chill Cold Storage (2°C - 4°C)',
      safeTransitWindow: shelfLifeHours <= 2 ? 'Within 45 - 60 minutes' : 'Under 90 minutes in insulated containers',
      spoilagePreventionTip: 'Avoid keeping cooked rice/gravy in the bacterial danger zone (5°C to 60°C) for over 2 hours. If transport exceeds 60 minutes, use insulated thermal chafing boxes.',
      criticalHACCPNote: 'Reheat to boiling (>74°C for 2 mins) before serving if temperature dips below 60°C during transit.'
    };
  }

  // Bakery, Bread, Buns, Cakes
  if (category === 'Bakery' || lower.includes('bread') || lower.includes('pav') || lower.includes('cake') || lower.includes('biscuit')) {
    return {
      source: 'expert-rules',
      preferredStorageType: 'Dry, Cool & Well-Ventilated Pantry (18°C - 22°C, Humidity <55%)',
      safeTransitWindow: 'Up to 3 - 4 hours in clean, moisture-barrier crates',
      spoilagePreventionTip: 'Keep elevated from ground level. Do not enclose warm bakery items in airtight plastic bags to prevent condensation and rapid mold formation.',
      criticalHACCPNote: 'Inspect for any surface fungal mold or sour odor before dispensing to beneficiaries.'
    };
  }

  // Raw Vegetables & Fruits
  if (category === 'Raw Ingredients' || lower.includes('potato') || lower.includes('tomato') || lower.includes('onion') || lower.includes('vegetable')) {
    return {
      source: 'expert-rules',
      preferredStorageType: 'Cooled Perishable Storage (8°C - 12°C) with perforated plastic crates',
      safeTransitWindow: 'Up to 6 - 8 hours in shaded, non-humid transport vehicle',
      spoilagePreventionTip: 'Separate ethylene-producing items (like ripe tomatoes/bananas) from leafy vegetables to prevent accelerated yellowing and rotting.',
      criticalHACCPNote: 'Thoroughly wash with clean potable water or 50ppm chlorine rinse before community cooking.'
    };
  }

  // Packaged or Canned Goods
  return {
    source: 'expert-rules',
    preferredStorageType: 'Ambient Room Temperature (15°C - 25°C) out of direct sunlight',
    safeTransitWindow: 'Up to 12 hours under normal road transit conditions',
    spoilagePreventionTip: 'Verify tamper-evident seal and expiry date (FSSAI mandatory check) prior to acceptance.',
    criticalHACCPNote: 'Reject any swollen, rusted, or punctured cans or leaking pouches immediately.'
  };
}
