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

export async function getWeatherData(
  location: string,
  lat?: number,
  lon?: number,
): Promise<WeatherData> {
  const params = new URLSearchParams({ location });
  if (lat !== undefined) params.set("lat", String(lat));
  if (lon !== undefined) params.set("lon", String(lon));

  const response = await fetch(`/api/weather?${params.toString()}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string" ? data.error : "Weather request failed.",
    );
  }

  return data as WeatherData;
}
