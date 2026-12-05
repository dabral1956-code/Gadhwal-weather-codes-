function getString(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

function getCondition(code: number): string {
  if (code === 0) return "Sunny";
  if (code === 1) return "Mostly Clear";
  if (code === 2) return "Partly Cloudy";
  if (code === 3) return "Cloudy";
  if (code === 45 || code === 48) return "Foggy";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rainy";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snowy";
  if ([95, 96, 99].includes(code)) return "Stormy";
  return "Cloudy";
}

function dayLabel(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
  });
}

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok || data?.error) {
    throw new Error(data?.reason || data?.message || `Weather service returned ${response.status}`);
  }
  return data;
}


// Best-effort burst limiter for each warm serverless instance.
// For strong global limits across all Vercel instances, add a shared rate-limit
// service or deploy a managed WAF/rate-limit rule as well.
const requestTimesByClient = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;

function getClientKey(req: any): string {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    // Vercel appends the connecting client address to this list.
    const parts = forwarded.split(",").map((part: string) => part.trim()).filter(Boolean);
    const lastIp = parts[parts.length - 1];
    if (lastIp) return lastIp.slice(0, 100);
  }

  const realIp = req.headers?.["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim().slice(0, 100);
  }
  return "unknown-client";
}

function isRateLimited(clientKey: string, now = Date.now()): boolean {
  const recent = (requestTimesByClient.get(clientKey) ?? [])
    .filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestTimesByClient.set(clientKey, recent);
    return true;
  }

  recent.push(now);
  requestTimesByClient.set(clientKey, recent);

  // Keep the in-memory map bounded on long-lived instances.
  if (requestTimesByClient.size > 5000) {
    for (const [key, timestamps] of requestTimesByClient) {
      if (!timestamps.some((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS)) {
        requestTimesByClient.delete(key);
      }
      if (requestTimesByClient.size <= 4000) break;
    }
  }

  return false;
}


// Resolve the browser's GPS coordinates to the nearest mapped locality.
// If reverse geocoding is unavailable or the exact locality is not mapped,
// the app still uses the coordinates for the weather forecast.
const locationNameCache = new Map<string, string>();

async function reverseGeocode(latitude: number, longitude: number): Promise<string | undefined> {
  const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const cached = locationNameCache.get(cacheKey);
  if (cached) return cached;

  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.search = new URLSearchParams({
      lat: String(latitude),
      lon: String(longitude),
      format: "jsonv2",
      zoom: "16",
      addressdetails: "1",
    }).toString();

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "GadhwalWeather/1.0 (https://github.com/dabral1956-code/Gadhwal-weather-codes-)",
        "Accept-Language": "en",
      },
    });
    if (!response.ok) return undefined;
    const result = await response.json();
    const address = result?.address ?? {};
    // Ask for a neighbourhood-level result, rather than a district/city-wide
    // label. The weather calculation still uses the exact browser GPS coords.
    const locality =
      address.neighbourhood ||
      address.suburb ||
      address.village ||
      address.hamlet ||
      address.town ||
      address.city ||
      address.municipality ||
      result?.name;
    if (typeof locality !== "string" || !locality.trim()) return undefined;

    const district = address.state_district || address.county;
    const state = address.state;
    const country = address.country;
    const label = [locality, district, state, country]
      .filter((part, index, all) => typeof part === "string" && part.length > 0 && all.indexOf(part) === index)
      .join(", ");
    locationNameCache.set(cacheKey, label);
    return label;
  } catch {
    return undefined;
  }
}

export default async function handler(req: any, res: any) {
  // Do not cache requests because the query may contain precise location coordinates.
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (isRateLimited(getClientKey(req))) {
    res.setHeader("Retry-After", "60");
    return res.status(429).json({
      error: "Too many weather requests. Please wait a minute and try again.",
    });
  }

  const requestedLocation = getString(req.query?.location)?.trim();
  const latString = getString(req.query?.lat);
  const lonString = getString(req.query?.lon);
  const latInput = latString === undefined ? undefined : Number(latString);
  const lonInput = lonString === undefined ? undefined : Number(lonString);
  const hasCoordinates =
    latInput !== undefined &&
    lonInput !== undefined &&
    Number.isFinite(latInput) &&
    Number.isFinite(lonInput);

  if (!requestedLocation) {
    return res.status(400).json({ error: "Please enter a city or location." });
  }

  if (
    requestedLocation.length > 120 ||
    /[\u0000-\u001F<>]/.test(requestedLocation)
  ) {
    return res.status(400).json({
      error: "Location must be under 120 characters and cannot contain control characters.",
    });
  }

  const hasAnyCoordinates = latString !== undefined || lonString !== undefined;
  if (
    hasAnyCoordinates &&
    (!latString?.trim() ||
      !lonString?.trim() ||
      !Number.isFinite(latInput) ||
      !Number.isFinite(lonInput) ||
      (latInput as number) < -90 ||
      (latInput as number) > 90 ||
      (lonInput as number) < -180 ||
      (lonInput as number) > 180)
  ) {
    return res.status(400).json({ error: "Invalid location coordinates." });
  }

  try {
    let latitude: number;
    let longitude: number;
    let displayLocation = requestedLocation;

    if (hasCoordinates) {
      latitude = latInput as number;
      longitude = lonInput as number;
      // When the app sends a known locality label with coordinates, keep that
      // label instead of replacing it with a possibly broader reverse-geocoded name.
      const locationRequestType = requestedLocation.toLowerCase();
      displayLocation =
        locationRequestType === "current location" || locationRequestType === "map selection"
          ? (await reverseGeocode(latitude, longitude)) ||
            (locationRequestType === "map selection" ? "Selected map location" : requestedLocation)
          : requestedLocation;
    } else {
      const geocodeUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
      geocodeUrl.search = new URLSearchParams({
        name: requestedLocation,
        count: "1",
        language: "en",
        format: "json",
      }).toString();

      const geocode = await fetchJson(geocodeUrl.toString());
      const place = geocode?.results?.[0];
      if (!place) {
        return res.status(404).json({
          error: `Could not find "${requestedLocation}". Please try another city name.`,
        });
      }

      latitude = place.latitude;
      longitude = place.longitude;
      displayLocation = [place.name, place.admin1, place.country]
        .filter((part, index, all) => typeof part === "string" && part.length > 0 && all.indexOf(part) === index)
        .join(", ");
    }

    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,visibility",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max,sunrise,sunset",
      forecast_days: "5",
      timezone: "auto",
    }).toString();

    const weather = await fetchJson(forecastUrl.toString());
    const current = weather.current;
    const daily = weather.daily;

    if (!current || !daily?.time?.length) {
      throw new Error("The weather provider returned incomplete data.");
    }

    const currentCode = Number(current.weather_code);
    const condition =
      Number(current.is_day) === 0 && [0, 1].includes(currentCode)
        ? "Clear Night"
        : getCondition(currentCode);
    const temperature = Number(current.temperature_2m);
    const high = Number(daily.temperature_2m_max?.[0] ?? temperature);
    const low = Number(daily.temperature_2m_min?.[0] ?? temperature);
    const forecast = daily.time.slice(0, 5).map((date: string, index: number) => {
      const rainChanceValue = daily.precipitation_probability_max?.[index];
      const rainChance =
        rainChanceValue === null || rainChanceValue === undefined || !Number.isFinite(Number(rainChanceValue))
          ? null
          : Number(rainChanceValue);

      return {
        day: dayLabel(date),
        high: Number(daily.temperature_2m_max?.[index] ?? temperature),
        low: Number(daily.temperature_2m_min?.[index] ?? temperature),
        condition: getCondition(Number(daily.weather_code?.[index] ?? current.weather_code)),
        precipitationProbability: rainChance,
        uvIndex: Number(daily.uv_index_max?.[index] ?? 0),
      };
    });

    const visibilityValue = current.visibility;
    const visibilityMeters = visibilityValue === null || visibilityValue === undefined
      ? Number.NaN
      : Number(visibilityValue);
    const visibility =
      Number.isFinite(visibilityMeters) && visibilityMeters >= 0
        ? `${Math.round(visibilityMeters / 1000)} km`
        : "—";
    const humidity = Number(current.relative_humidity_2m ?? 0);
    const windSpeed = Number(current.wind_speed_10m ?? 0);
    const uvIndex = Number(daily.uv_index_max?.[0] ?? 0);
    const feelsLike = Number(current.apparent_temperature ?? temperature);
    const precipitation = Number(current.precipitation ?? 0);
    const timezone = String(weather.timezone_abbreviation || weather.timezone || "Local time");
    const sunrise = typeof daily.sunrise?.[0] === "string" ? daily.sunrise[0] : null;
    const sunset = typeof daily.sunset?.[0] === "string" ? daily.sunset[0] : null;
    const updatedAt = typeof current.time === "string" ? current.time : new Date().toISOString();

    return res.status(200).json({
      location: displayLocation,
      latitude,
      longitude,
      temperature,
      feelsLike,
      condition,
      high,
      low,
      humidity,
      windSpeed,
      uvIndex,
      visibility,
      precipitation,
      updatedAt,
      timezone,
      sunrise,
      sunset,
      forecast,
      summary: `Current conditions in ${displayLocation}: ${condition.toLowerCase()}, ${Math.round(temperature)}°C. It feels like ${Math.round(feelsLike)}°C. Today's high is ${Math.round(high)}°C and low is ${Math.round(low)}°C.`,
    });
  } catch (error) {
    console.error("Weather API error:", error);
    return res.status(502).json({
      error: "The weather service is temporarily unavailable. Please try again in a moment.",
    });
  }
}
