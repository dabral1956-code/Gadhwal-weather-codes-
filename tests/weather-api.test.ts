import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/weather.ts";

function makeResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

async function callHandler({
  method = "GET",
  query = {},
  ip = "198.51.100.10",
}: {
  method?: string;
  query?: Record<string, unknown>;
  ip?: string;
} = {}) {
  let statusCode = 200;
  let body: unknown;
  const headers: Record<string, string> = {};
  const response = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    setHeader(name: string, value: string) {
      headers[name] = value;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
  };

  await handler(
    {
      method,
      query,
      headers: {
        "x-forwarded-for": ip,
        "x-real-ip": ip,
      },
    } as any,
    response as any,
  );

  return { statusCode, body: body as any, headers };
}

test("rejects non-GET requests and sets security/cache headers", async () => {
  const result = await callHandler({ method: "POST", ip: "198.51.100.21" });
  assert.equal(result.statusCode, 405);
  assert.equal(result.headers["Cache-Control"], "no-store");
  assert.equal(result.headers["X-Content-Type-Options"], "nosniff");
  assert.equal(result.headers.Allow, "GET");
});

test("rejects invalid GPS coordinates before making outbound requests", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error("Unexpected outbound request");
  }) as typeof fetch;

  try {
    const result = await callHandler({
      query: { location: "Current Location", lat: "120", lon: "80" },
      ip: "198.51.100.22",
    });
    assert.equal(result.statusCode, 400);
    assert.equal(result.body.error, "Invalid location coordinates.");
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("returns current weather and useful five-day forecast fields", async () => {
  const originalFetch = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);

    if (url.startsWith("https://geocoding-api.open-meteo.com/v1/search")) {
      return makeResponse({
        results: [
          {
            name: "Mathura",
            admin1: "Uttar Pradesh",
            country: "India",
            latitude: 27.4924,
            longitude: 77.6737,
          },
        ],
      }) as Response;
    }

    if (url.startsWith("https://api.open-meteo.com/v1/forecast")) {
      return makeResponse({
        timezone: "Asia/Kolkata",
        timezone_abbreviation: "IST",
        current: {
          time: "2026-12-05T15:00",
          temperature_2m: 17,
          relative_humidity_2m: 48,
          apparent_temperature: 16,
          is_day: 1,
          precipitation: 0,
          weather_code: 1,
          wind_speed_10m: 9,
          visibility: 10000,
        },
        daily: {
          time: [
            "2026-12-05",
            "2026-12-06",
            "2026-12-07",
            "2026-12-08",
            "2026-12-09",
          ],
          weather_code: [1, 0, 2, 3, 61],
          temperature_2m_max: [24, 25, 23, 22, 21],
          temperature_2m_min: [13, 14, 12, 11, 10],
          uv_index_max: [4, 4, 3, 3, 2],
          precipitation_probability_max: [0, 5, 10, 20, 60],
          sunrise: [
            "2026-12-05T06:55",
            "2026-12-06T06:55",
            "2026-12-07T06:56",
            "2026-12-08T06:56",
            "2026-12-09T06:57",
          ],
          sunset: [
            "2026-12-05T17:25",
            "2026-12-06T17:25",
            "2026-12-07T17:25",
            "2026-12-08T17:25",
            "2026-12-09T17:25",
          ],
        },
      }) as Response;
    }

    throw new Error(`Unexpected outbound URL: ${url}`);
  }) as typeof fetch;

  try {
    const result = await callHandler({
      query: { location: "Mathura" },
      ip: "198.51.100.23",
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.body.location, "Mathura, Uttar Pradesh, India");
    assert.equal(result.body.latitude, 27.4924);
    assert.equal(result.body.longitude, 77.6737);
    assert.equal(result.body.temperature, 17);
    assert.equal(result.body.feelsLike, 16);
    assert.equal(result.body.high, 24);
    assert.equal(result.body.low, 13);
    assert.equal(result.body.timezone, "IST");
    assert.equal(result.body.forecast.length, 5);
    assert.equal(result.body.forecast[0].high, 24);
    assert.equal(result.body.forecast[0].low, 13);
    assert.equal(result.body.forecast[4].precipitationProbability, 60);
    assert.equal(result.body.alerts, undefined);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("applies a best-effort burst limit to a single client", async () => {
  const ip = "198.51.100.24";
  let lastResult: Awaited<ReturnType<typeof callHandler>> | undefined;

  for (let attempt = 0; attempt < 61; attempt += 1) {
    lastResult = await callHandler({ query: {}, ip });
  }

  assert.equal(lastResult?.statusCode, 429);
  assert.equal(lastResult?.headers["Retry-After"], "60");
});
