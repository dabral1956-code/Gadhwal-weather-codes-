import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface WeatherData {
  location: string;
  temperature: number;
  condition: string;
  high: number;
  low: number;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  visibility: string;
  forecast: Array<{
    day: string;
    temp: number;
    condition: string;
  }>;
  summary: string;
  alerts?: Array<{
    title: string;
    severity: "Low" | "Moderate" | "High" | "Extreme";
    description: string;
  }>;
}

export async function getWeatherData(location: string, lat?: number, lon?: number): Promise<WeatherData> {
  const prompt = lat && lon 
    ? `Get current weather, 5-day forecast, and any official weather alerts/warnings (like severe storm, heat, or flood warnings) for coordinates ${lat}, ${lon} (${location}).`
    : `Get current weather, 5-day forecast, and any official weather alerts/warnings (like severe storm, heat, or flood warnings) for ${location}.`;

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
          condition: { type: Type.STRING, description: "One of: Sunny, Cloudy, Rainy, Snowy, Stormy, Partly Cloudy" },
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
                condition: { type: Type.STRING }
              },
              required: ["day", "temp", "condition"]
            }
          },
          summary: { type: Type.STRING, description: "A brief, poetic summary of today's weather." },
          alerts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ["Low", "Moderate", "High", "Extreme"] },
                description: { type: Type.STRING }
              },
              required: ["title", "severity", "description"]
            }
          }
        },
        required: ["location", "temperature", "condition", "high", "low", "humidity", "windSpeed", "forecast", "summary"]
      }
    }
  });

  return JSON.parse(response.text || "{}") as WeatherData;
}
