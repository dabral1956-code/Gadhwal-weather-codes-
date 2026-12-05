import { access, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const failures = [];
const checks = [];

async function read(relativePath) {
  return readFile(path.join(root, relativePath), "utf8");
}

async function exists(relativePath) {
  try {
    await access(path.join(root, relativePath));
    return true;
  } catch {
    return false;
  }
}

function assert(condition, message) {
  checks.push(message);
  if (!condition) failures.push(message);
}

for (const file of [
  "index.html",
  "package.json",
  "package-lock.json",
  "metadata.json",
  "vite.config.ts",
  "vercel.json",
  "src/main.tsx",
  "src/App.tsx",
  "src/components/WeatherIcon.tsx",
  "src/components/ForecastCard.tsx",
  "src/components/DetailItem.tsx",
  "src/components/WeatherMap.tsx",
  "src/index.css",
  "src/lib/weather.ts",
  "src/lib/utils.ts",
  "api/weather.ts",
  "public/robots.txt",
  "public/sitemap.xml",
  "README.md",
]) {
  assert(await exists(file), `Required file exists: ${file}`);
}

const packageJson = JSON.parse(await read("package.json"));
const packageLock = JSON.parse(await read("package-lock.json"));
const metadata = JSON.parse(await read("metadata.json"));
const vercel = JSON.parse(await read("vercel.json"));
const indexHtml = await read("index.html");
const app = await read("src/App.tsx");
const forecastCard = await read("src/components/ForecastCard.tsx");
const weatherApi = await read("api/weather.ts");
const weatherClient = await read("src/lib/weather.ts");
const sitemap = await read("public/sitemap.xml");
const robots = await read("public/robots.txt");

assert(packageJson.name === "gadhwal-weather", "Package name is descriptive");
assert(packageLock.name === packageJson.name, "Lockfile package name matches package.json");
assert(packageLock.version === packageJson.version, "Lockfile version matches package.json");
assert(Boolean(packageJson.scripts?.build), "Build script is configured");
assert(Boolean(packageJson.scripts?.check), "Project check script is configured");
assert(indexHtml.includes("<title>Gadhwal Weather"), "HTML page title describes the app");
assert(indexHtml.includes('name="description"'), "Search description is present");
assert(indexHtml.includes('name="robots" content="index, follow'), "Search crawling is not accidentally disabled");
assert(metadata.name === "Gadhwal Weather", "App metadata uses the correct app name");
assert(!metadata.description.toLowerCase().includes("gemini"), "App metadata does not claim the removed Gemini integration");
assert(app.includes("requestMyLocation"), "Manual GPS location action exists");
assert(app.includes('role="dialog"'), "Location permission prompt is available when GPS is unavailable");
assert(app.includes("locationNotice"), "Fallback location is disclosed to the visitor");
assert(forecastCard.includes("precipitationProbability"), "Forecast UI includes precipitation probability");
assert(app.includes("feelsLike"), "Dashboard includes feels-like temperature");
assert(app.includes("WeatherMap"), "Interactive map is included in the dashboard");
assert(app.includes("./components/WeatherIcon"), "Weather icon is a separate reusable component");
assert(app.includes("./components/ForecastCard"), "Forecast card is a separate reusable component");
assert(app.includes("./components/DetailItem"), "Weather detail is a separate reusable component");
assert(app.includes("weather-gradient-snow"), "Snow conditions have a dedicated visual scene");
assert(weatherClient.includes("latitude: number"), "Weather response exposes selected coordinates");
assert(indexHtml.includes("leaflet@1.9.4/dist/leaflet.js"), "Interactive map library is loaded");
assert(vercel.headers?.[0]?.headers?.some((header) => header.value.includes("tile.openstreetmap.org")), "Map tiles are allowed by content security policy");
assert(!app.includes("weather.alerts"), "UI does not claim unimplemented weather alerts");
assert(weatherApi.includes("RATE_LIMIT_MAX_REQUESTS"), "API has a best-effort burst limit");
assert(weatherApi.includes("Invalid location coordinates"), "API validates coordinates");
assert(weatherApi.includes("no-store"), "Weather responses are not cached by browsers");
assert(weatherClient.includes("Weather request failed"), "Client handles failed API responses");
assert(vercel.headers?.[0]?.headers?.some((header) => header.key === "Content-Security-Policy"), "Content Security Policy header is configured");
assert(vercel.headers?.[0]?.headers?.some((header) => header.key === "X-Content-Type-Options"), "MIME sniffing protection header is configured");
assert(sitemap.includes("https://gadhwal-weather-codes.vercel.app/"), "Sitemap contains the production URL");
assert(robots.includes("/sitemap.xml"), "robots.txt references the sitemap");
assert(!(await exists("src/src")), "Obsolete deeply nested duplicate source tree is removed");

if (failures.length > 0) {
  console.error("Project check failed:");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Project structure/configuration check passed (${checks.length} checks).`);
}
