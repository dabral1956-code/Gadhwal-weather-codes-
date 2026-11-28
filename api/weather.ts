import { GoogleGenAI, Type } from "@google/genai";

function getQueryValue(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Missing GEMINI_API_KEY environment variable in Vercel.",
    });
  }

  const location = getQueryValue(req.query?.location)?.trim();
  const latString = getQueryValue(req.query?.lat);
  const lonString = getQueryValue(req.query?.lon);
  const lat = latString === undefined ? undefined : Number(latString);
  const lon = lonString === undefined ? undefined : Number(lonString);

  if (!location) {
    return res.status(400).json({ error: "Please provide a location." });
  }

  const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lon);
  const prompt = hasCoordinates
    ? `Get current weather, 5-day forecast, and any official weather alerts/warnings (such as severe storm, heat, or flood warnings) for coordinates ${lat}, ${lon} (${location}).`
    : `Get current weather, 5-day forecast, and any official weather alerts/warnings (such as severe storm, heat, or flood warnings) for ${location}.`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            location: { type: Type.STRING },
            temperature: { type: Type.NUMBER },
            condition: {
              type: Type.STRING,
              description: "One of: Sunny, Cloudy, Rainy, Snowy, Stormy, Partly Cloudy",
            },
            high: { type: Type.NUMBER },
            low: { type: Type.NUMBER },
            humidity: { type: Type.NUMBER },
            windSpeed: { type: Type.NUMBER },
            uvIndex: { type: Type.NUMBER },
            visibility: { type: Type.STRING },
            forecast: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  temp: { type: Type.NUMBER },
                  condition: { type: Type.STRING },
                },
                required: ["day", "temp", "condition"],
              },
            },
            summary: {
              type: Type.STRING,
              description: "A brief summary of today's weather.",
            },
            alerts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  severity: {
                    type: Type.STRING,
                    enum: ["Low", "Moderate", "High", "Extreme"],
                  },
                  description: { type: Type.STRING },
                },
                required: ["title", "severity", "description"],
              },
            },
          },
          required: [
            "location",
            "temperature",
            "condition",
            "high",
            "low",
            "humidity",
            "windSpeed",
            "forecast",
            "summary",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      return res.status(502).json({ error: "Gemini returned an empty response." });
    }

    return res.status(200).json(JSON.parse(text));
  } catch (error) {
    console.error("Weather API error:", error);
    return res.status(502).json({
      error: "Gemini could not return weather data. Check the API key, API access, and quota.",
    });
  }
}
