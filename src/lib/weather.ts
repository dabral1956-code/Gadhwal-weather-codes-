export interface ForecastDay {
  day: string;
  high: number;
  low: number;
  condition: string;
  precipitationProbability: number | null;
  uvIndex: number;
}

export interface WeatherData {
  location: string;
  latitude: number;
  longitude: number;
  temperature: number;
  feelsLike: number;
  condition: string;
  high: number;
  low: number;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  visibility: string;
  precipitation: number;
  updatedAt: string;
  timezone: string;
  sunrise: string | null;
  sunset: string | null;
  forecast: ForecastDay[];
  summary: string;
}

export async function getWeatherData(
  location: string,
  lat?: number,
  lon?: number,
): Promise<WeatherData> {
  const params = new URLSearchParams({ location });
  if (lat !== undefined) params.set("lat", String(lat));
  if (lon !== undefined) params.set("lon", String(lon));

  const response = await fetch(`/api/weather?${params.toString()}`);
  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new Error("The weather service returned an unreadable response. Please try again.");
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : "Weather request failed. Please try again.";
    throw new Error(message);
  }

  return data as WeatherData;
}
