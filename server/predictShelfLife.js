const MAX_REQUEST_BYTES = 16 * 1024;
const META_CHAT_COMPLETIONS_URL = 'https://api.meta.ai/v1/chat/completions';
const META_MODEL = 'muse-spark-1.3';

const SYSTEM_PROMPT = `You are an FSSAI Food Safety & Logistics Compliance AI for RasoiLink (India). Evaluate surplus food listings against FSSAI Temperature Danger Zone rules (5°C–60°C):
- High-risk cooked foods (dairy, paneer, meat, fish, rice, gravies) have a strict 4-hour total ambient safe window from preparation.
- Medium-risk items (dry rotis, parathas, plain baked goods) have a 4–6 hour ambient window if kept dry and ventilated.
- Low-risk items (unopened packaged food, whole fruits) have 12–48+ hours.
- If is_cold_stored is true (verified <= 5°C or >= 60°C), extend remaining safe window appropriately based on food type.
Calculate remaining_shelf_life_hours by subtracting time_elapsed_hours from the applicable FSSAI limit. If remaining time <= 0, set is_safe_to_list to false.

Return ONLY valid JSON with this exact schema:
{
  "is_safe_to_list": boolean,
  "risk_tier": "Low" | "Medium" | "High",
  "remaining_shelf_life_hours": number,
  "fssai_rule_applied": "string",
  "storage_way": "string (actionable storage advice to maximize shelf life before pickup)",
  "transportation_way": "string (specific container/transport instructions for the NGO)",
  "shelf_life_extension_tip": "string (one practical tip to extend safe window)"
}`;

const PREDICTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    is_safe_to_list: { type: 'boolean' },
    risk_tier: { type: 'string', enum: ['Low', 'Medium', 'High'] },
    remaining_shelf_life_hours: { type: 'number' },
    fssai_rule_applied: { type: 'string' },
    storage_way: { type: 'string' },
    transportation_way: { type: 'string' },
    shelf_life_extension_tip: { type: 'string' }
  },
  required: [
    'is_safe_to_list',
    'risk_tier',
    'remaining_shelf_life_hours',
    'fssai_rule_applied',
    'storage_way',
    'transportation_way',
    'shelf_life_extension_tip'
  ]
};

const VALID_CATEGORIES = new Set([
  'Cooked Meal',
  'Raw Ingredients',
  'Bakery',
  'Packaged'
]);

class RequestError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function readRequestBody(req) {
  if (req.body !== undefined) {
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(body, 'utf8') > MAX_REQUEST_BYTES) {
      throw new RequestError('Request body is too large.', 413);
    }

    try {
      return typeof req.body === 'string' ? JSON.parse(body) : req.body;
    } catch {
      throw new RequestError('Request body must be valid JSON.', 400);
    }
  }

  let rawBody = '';
  for await (const chunk of req) {
    rawBody += chunk.toString();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_REQUEST_BYTES) {
      throw new RequestError('Request body is too large.', 413);
    }
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new RequestError('Request body must be valid JSON.', 400);
  }
}

function validateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new RequestError('A JSON object is required.', 400);
  }

  const foodDescription = typeof input.food_description === 'string'
    ? input.food_description.trim()
    : '';
  const packagingNotes = typeof input.packaging_notes === 'string'
    ? input.packaging_notes.trim()
    : '';
  const elapsedHours = input.time_elapsed_hours;

  if (!foodDescription || foodDescription.length > 300) {
    throw new RequestError('Food description must be between 1 and 300 characters.', 400);
  }
  if (!VALID_CATEGORIES.has(input.category)) {
    throw new RequestError('Choose a valid food category.', 400);
  }
  if (typeof elapsedHours !== 'number' || !Number.isFinite(elapsedHours) ||
    elapsedHours < 0 || elapsedHours > 72) {
    throw new RequestError('Elapsed preparation time must be between 0 and 72 hours.', 400);
  }
  if (typeof input.packaging_notes !== 'string' || packagingNotes.length > 500) {
    throw new RequestError('Packaging notes must be 500 characters or fewer.', 400);
  }
  if (typeof input.is_cold_stored !== 'boolean') {
    throw new RequestError('Cold-chain confirmation must be true or false.', 400);
  }

  return {
    food_description: foodDescription,
    category: input.category,
    time_elapsed_hours: elapsedHours,
    packaging_notes: packagingNotes,
    is_cold_stored: input.is_cold_stored
  };
}

function getConfiguredApiKey(apiKey) {
  if (apiKey !== undefined) return apiKey;
  return process.env.MODE_API_KEY || '';
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function normalizePrediction(value) {
  if (!value || typeof value !== 'object' ||
    typeof value.is_safe_to_list !== 'boolean' ||
    !['Low', 'Medium', 'High'].includes(value.risk_tier) ||
    typeof value.remaining_shelf_life_hours !== 'number' ||
    !Number.isFinite(value.remaining_shelf_life_hours)) {
    throw new Error('Meta returned an invalid prediction.');
  }

  const textFields = [
    'fssai_rule_applied',
    'storage_way',
    'transportation_way',
    'shelf_life_extension_tip'
  ];
  for (const field of textFields) {
    if (typeof value[field] !== 'string' || !value[field].trim()) {
      throw new Error('Meta returned an incomplete prediction.');
    }
  }

  return {
    is_safe_to_list: value.is_safe_to_list && value.remaining_shelf_life_hours > 0,
    risk_tier: value.risk_tier,
    remaining_shelf_life_hours: value.remaining_shelf_life_hours,
    fssai_rule_applied: value.fssai_rule_applied.trim(),
    storage_way: value.storage_way.trim(),
    transportation_way: value.transportation_way.trim(),
    shelf_life_extension_tip: value.shelf_life_extension_tip.trim()
  };
}

export function createPredictShelfLifeHandler({
  apiKey,
  fetchImpl = globalThis.fetch
} = {}) {
  return async function predictShelfLife(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'Use POST to request a shelf-life prediction.' });
      return;
    }

    let input;
    try {
      input = validateInput(await readRequestBody(req));
    } catch (error) {
      if (error instanceof RequestError) {
        sendJson(res, error.statusCode, { error: error.message });
        return;
      }
      sendJson(res, 400, { error: 'Request body must be valid JSON.' });
      return;
    }

    const configuredApiKey = getConfiguredApiKey(apiKey);
    if (!configuredApiKey) {
      sendJson(res, 503, { error: 'The server-side Meta Model API key is not configured.' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);

    try {
      const upstreamResponse = await fetchImpl(META_CHAT_COMPLETIONS_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${configuredApiKey}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: META_MODEL,
          temperature: 0,
          max_completion_tokens: 1500,
          store: false,
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'fssai_shelf_life_prediction',
              strict: true,
              schema: PREDICTION_SCHEMA
            }
          },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: JSON.stringify(input) }
          ]
        })
      });

      if (!upstreamResponse.ok) {
        console.error(`Meta shelf-life prediction failed with HTTP ${upstreamResponse.status}.`);
        sendJson(res, 502, { error: 'The shelf-life prediction service could not complete the request.' });
        return;
      }

      const completion = await upstreamResponse.json();
      if (completion?.choices?.[0]?.finish_reason === 'length') {
        throw new Error('Meta exhausted the completion token limit before returning a prediction.');
      }
      const content = completion?.choices?.[0]?.message?.content;
      let modelResult;
      if (typeof content === 'string') {
        modelResult = JSON.parse(content);
      } else if (content && typeof content === 'object' && !Array.isArray(content)) {
        modelResult = content;
      } else {
        throw new Error('Meta returned no JSON prediction.');
      }

      const prediction = normalizePrediction(modelResult);
      sendJson(res, 200, prediction);
    } catch (error) {
      if (controller.signal.aborted) {
        sendJson(res, 504, { error: 'The shelf-life prediction timed out. Please try again.' });
      } else {
        console.error('Shelf-life prediction failed:', error);
        sendJson(res, 502, { error: 'The shelf-life prediction service returned an invalid response.' });
      }
    } finally {
      clearTimeout(timeout);
    }
  };
}
