# Gadhwal Weather

A responsive weather dashboard for Kaudia Range / Tehri Garhwal and other searched locations. The app displays current conditions and a five-day forecast.

**Live website:** https://gadhwal-weather-codes.vercel.app/  
**Source code:** https://github.com/dabral1956-code/Gadhwal-weather-codes-

## Features

- Current weather from the browser's geolocation, with an explicitly labelled Kaudia Range fallback when location cannot be detected.
- Search for a city or place by name.
- Current temperature, feels-like temperature, daily high and low, humidity, wind speed, precipitation, visibility, and daily maximum UV index.
- Five-day forecast with daily highs and lows, weather condition, precipitation probability, and daily maximum UV.
- Sunrise, sunset, location-aware local time, responsive weather cards, and condition-aware icons.

## Technology

- React and TypeScript
- Vite
- Tailwind CSS
- Vercel serverless API route at `/api/weather`
- Open-Meteo Forecast API and Geocoding API
- OpenStreetMap Nominatim reverse geocoding for locality labels

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Vite will print the local development URL.

Create a production build with:

```bash
npm run build
```

Run the automated API tests with:

```bash
npm test
```

Run the repository structure/configuration smoke check with:

```bash
npm run check
```

The production build runs the structure check, API tests, and then Vite. These checks do not replace browser/device testing or an independent security audit.

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Use the Vite framework preset, `npm run build` as the build command, and `dist` as the output directory.
3. Deploy. Commits to the configured production branch trigger deployments automatically.
4. After a deployment reports **Ready**, test city search, GPS permission allowed/denied, a place not found, and the `/api/weather` endpoint.

The current weather integration does not require a Gemini API key. Do not add private credentials to client-side code or commit real secrets.

## Data accuracy and limitations

- Forecast values are model/API output for the selected coordinates, not guaranteed measurements from a weather station at the exact point.
- The fallback coordinates identify an approximate point around Kaudia Range; when GPS fails, the app now shows a notice so a visitor is not silently told this is their actual location.
- Official severe-weather alerts are not currently integrated. Do not rely on this site for emergency warnings.
- Current temperatures, visibility, and forecast conditions can vary by time, model, and elevation.

## Security notes

- The API validates location input and coordinates, only accepts GET requests, sends no-store response headers, and applies a best-effort in-memory burst limiter.
- The in-memory limiter is per warm serverless instance; it is not a global distributed rate limiter. Configure Vercel Firewall/WAF rules for stronger edge-level protection.
- Security headers are configured in `vercel.json`. Confirm the production response headers after deployment; a configuration file alone does not prove every control is effective.
- The site is intentionally public. Public access means visitors and automated clients can request the site; no browser-only technique can guarantee blocking every AI agent or scraper.

## Data attribution

- Weather and forecast data: [Open-Meteo](https://open-meteo.com/)
- Locality name data: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
