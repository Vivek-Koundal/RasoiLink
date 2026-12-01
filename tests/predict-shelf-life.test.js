import assert from 'node:assert/strict';
import test from 'node:test';
import { createPredictShelfLifeHandler } from '../server/predictShelfLife.js';

const requestBody = {
  food_description: 'Paneer curry',
  category: 'Cooked Meal',
  time_elapsed_hours: 1,
  packaging_notes: 'Kept in insulated containers.',
  is_cold_stored: false
};

function createResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body) {
      this.body = JSON.parse(body);
    }
  };
}

async function callHandler(handler, { method = 'POST', body = requestBody } = {}) {
  const response = createResponse();
  await handler({ method, body }, response);
  return response;
}

function modelResponse(prediction) {
  return {
    ok: true,
    status: 200,
    async json() {
      return {
        choices: [{ message: { content: JSON.stringify(prediction) } }]
      };
    }
  };
}

const safePrediction = {
  is_safe_to_list: true,
  risk_tier: 'High',
  remaining_shelf_life_hours: 3,
  fssai_rule_applied: 'Cooked food has a four-hour ambient window.',
  storage_way: 'Keep above 60°C in a covered hot-holding unit.',
  transportation_way: 'Use a sealed insulated food-grade carrier.',
  shelf_life_extension_tip: 'Keep the food out of the temperature danger zone.'
};

test('predictor validates input before calling Meta', async () => {
  let fetchCalled = false;
  const handler = createPredictShelfLifeHandler({
    apiKey: 'test-key',
    fetchImpl: async () => {
      fetchCalled = true;
      return modelResponse(safePrediction);
    }
  });

  const response = await callHandler(handler, {
    body: { ...requestBody, category: 'Unknown' }
  });

  assert.equal(response.statusCode, 400);
  assert.equal(fetchCalled, false);
});

test('predictor requests strict JSON and returns validated logistics advice', async () => {
  let upstreamRequest;
  const handler = createPredictShelfLifeHandler({
    apiKey: 'test-key',
    fetchImpl: async (url, options) => {
      upstreamRequest = { url, options: JSON.parse(options.body) };
      return modelResponse(safePrediction);
    }
  });

  const response = await callHandler(handler);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.is_safe_to_list, true);
  assert.equal(response.body.remaining_shelf_life_hours, 3);
  assert.equal(response.body.transportation_way, safePrediction.transportation_way);
  assert.equal(upstreamRequest.url, 'https://api.meta.ai/v1/chat/completions');
  assert.equal(upstreamRequest.options.response_format.type, 'json_schema');
  assert.equal(upstreamRequest.options.response_format.json_schema.strict, true);
  assert.equal(upstreamRequest.options.model, 'muse-spark-1.3');
  assert.equal(upstreamRequest.options.messages[1].content, JSON.stringify(requestBody));
});

test('predictor accepts JSON schema content returned as an object', async () => {
  const handler = createPredictShelfLifeHandler({
    apiKey: 'test-key',
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return { choices: [{ message: { content: safePrediction } }] };
      }
    })
  });

  const response = await callHandler(handler);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.remaining_shelf_life_hours, 3);
  assert.equal(response.body.transportation_way, safePrediction.transportation_way);
});

test('predictor blocks a model result with no remaining safe shelf life', async () => {
  const handler = createPredictShelfLifeHandler({
    apiKey: 'test-key',
    fetchImpl: async () => modelResponse({
      ...safePrediction,
      remaining_shelf_life_hours: 0
    })
  });

  const response = await callHandler(handler);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.is_safe_to_list, false);
});

test('predictor reports a missing server-side key explicitly', async () => {
  const handler = createPredictShelfLifeHandler({
    apiKey: '',
    fetchImpl: async () => {
      throw new Error('Meta must not be called without a key.');
    }
  });

  const response = await callHandler(handler);

  assert.equal(response.statusCode, 503);
  assert.match(response.body.error, /API key is not configured/);
});

test('predictor uses only MODE_API_KEY from the server environment', async () => {
  const names = ['MODE_API_KEY', 'MODEL_API_KEY', 'META_API_KEY'];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  let authorization;

  try {
    process.env.MODE_API_KEY = 'selected-key';
    process.env.MODEL_API_KEY = 'ignored-key';
    process.env.META_API_KEY = 'ignored-key';

    const handler = createPredictShelfLifeHandler({
      fetchImpl: async (url, options) => {
        authorization = options.headers.Authorization;
        return modelResponse(safePrediction);
      }
    });
    const response = await callHandler(handler);

    assert.equal(response.statusCode, 200);
    assert.equal(authorization, 'Bearer selected-key');
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('predictor does not fall back to alternate server key names', async () => {
  const names = ['MODE_API_KEY', 'MODEL_API_KEY', 'META_API_KEY'];
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
  let fetchCalled = false;

  try {
    delete process.env.MODE_API_KEY;
    process.env.MODEL_API_KEY = 'ignored-key';
    process.env.META_API_KEY = 'ignored-key';

    const handler = createPredictShelfLifeHandler({
      fetchImpl: async () => {
        fetchCalled = true;
        return modelResponse(safePrediction);
      }
    });
    const response = await callHandler(handler);

    assert.equal(response.statusCode, 503);
    assert.equal(fetchCalled, false);
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('predictor only accepts POST requests', async () => {
  const handler = createPredictShelfLifeHandler({ apiKey: 'test-key' });
  const response = await callHandler(handler, { method: 'GET' });

  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, 'POST');
});
