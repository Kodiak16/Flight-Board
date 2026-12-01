// Replace with your live Cloudflare Worker URL from the preview area
const RADAR_WORKER_URL = "https://sky-radar-relay.kodi-larosa16.workers.dev";

// Cache route lookups so we don't re-fetch the same flight repeatedly
const routeCache = {};

// 1. Fetches live planes near the user from your Cloudflare Worker
async function fetchLiveFlights(lat, lon, radiusMiles) {
  const distNm = Math.round(radiusMiles * 0.868976);
  const url = `${RADAR_WORKER_URL}?lat=${lat}&lon=${lon}&dist=${distNm}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error("Radar fetch failed");
  const data = await response.json();

  const rawAircraft = data.ac || [];

  // Filter out aircraft without coordinates or callsigns
  const validAircraft = rawAircraft.filter(
    (plane) => plane.lat && plane.lon && plane.flight && plane.flight.trim() !== ""
  );

  // Map raw ADS-B fields into our app's clean flight format
  return validAircraft.map((plane) => {
    const cleanCallsign = plane.flight.trim();
    const isGrounded = plane.alt_baro === "ground" || plane.alt_baro === 0;

    return {
      callsign: cleanCallsign,
      airline: "SEARCHING...",
      origin: "PHX",
      dest: "---",
      altitude: isGrounded ? 0 : Number(plane.alt_baro) || 0,
      onGround: isGrounded,
      lat: plane.lat,
      lon: plane.lon,
      destInfo: null
    };
  });
}

// 2. Looks up Airline, Origin, and Destination for a flight callsign
async function fetchFlightRoute(callsign) {
  const clean = callsign.replace(/\s+/g, "");
  if (routeCache[clean]) return routeCache[clean];

  try {
    const routeHost = ["https://api", "adsbdb", "com"].join(".");
    const res = await fetch(`${routeHost}/v0/callsign/${clean}`);
    if (!res.ok) throw new Error("No route");
    const data = await res.json();

    const route = data.response?.flightroute;
    if (!route) throw new Error("Private/unlisted flight");

    const parsed = {
      airline: (route.airline?.name || "COMMERCIAL").toUpperCase(),
      origin: route.origin?.iata_code || "LOCAL",
      dest: route.destination?.iata_code || "LOCAL",
      destCity: route.destination?.municipality || route.destination?.name || "UNKNOWN CITY",
      destCountry: route.destination?.country_iso_name || "INTL",
      destLat: route.destination?.latitude,
      destLon: route.destination?.longitude
    };

    routeCache[clean] = parsed;
    return parsed;
  } catch {
    const fallback = {
      airline: "PRIVATE / LOCAL",
      origin: "PHX",
      dest: "LCL",
      destCity: "Phoenix, Arizona",
      destCountry: "USA",
      destLat: 33.4352,
      destLon: -112.0101
    };
    routeCache[clean] = fallback;
    return fallback;
  }
}

// 3. Fetches live weather for the destination postcard
async function fetchDestinationWeather(lat, lon) {
  if (!lat || !lon) return "WEATHER UNAVAILABLE";

  try {
    const weatherHost = ["https://api", "open-meteo", "com"].join(".");
    const url = `${weatherHost}/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=fahrenheit`;
    const res = await fetch(url);
    const data = await res.json();

    const temp = Math.round(data.current_weather.temperature);
    const code = data.current_weather.weathercode;
    const desc = describeWeatherCode(code);

    return `${temp}°F • ${desc}`;
  } catch {
    return "WEATHER UNAVAILABLE";
  }
}

// Converts Open-Meteo WMO weather codes into vintage postcard text
function describeWeatherCode(code) {
  if (code === 0) return "CLEAR SKY";
  if (code <= 3) return "PARTLY CLOUDY";
  if (code <= 48) return "FOGGY / MIST";
  if (code <= 67) return "RAIN SHOWERS";
  if (code <= 77) return "SNOWFALL";
  if (code <= 82) return "HEAVY RAIN";
  return "STORMY SKIES";
}

// 4. Fetches dynamic city art from Wikipedia (with smart search fallback)
// 4. Fetches dynamic city art from Wikipedia; returns null if none found
async function fetchDestinationArt(cityName) {
  if (!cityName || cityName === "UNKNOWN CITY") return null;

  const stateMap = {
    AZ: "Arizona", CA: "California", CO: "Colorado", NV: "Nevada",
    TX: "Texas", WA: "Washington", OR: "Oregon", UT: "Utah",
    NM: "New Mexico", IL: "Illinois", NY: "New York", FL: "Florida"
  };

  let cleaned = cityName
    .replace(/International Airport|Municipal Airport|Regional Airport|Airport/gi, "")
    .trim();

  cleaned = cleaned.replace(/,\s*([A-Z]{2})$/, (_, abbr) =>
    stateMap[abbr] ? `, ${stateMap[abbr]}` : `, ${abbr}`
  );

  const wikiHost = ["https://en", "wikipedia", "org"].join(".");

  try {
    // Attempt 1: Direct Wikipedia page summary
    const directTitle = encodeURIComponent(cleaned.replace(/\s+/g, "_"));
    const directRes = await fetch(`${wikiHost}/api/rest_v1/page/summary/${directTitle}`);
    if (directRes.ok) {
      const directData = await directRes.json();
      if (directData.thumbnail?.source) {
        return directData.thumbnail.source.replace(/\/\d+px-/, "/800px-");
      }
    }

    // Attempt 2: Wikipedia search API fallback
    const searchUrl =
      `${wikiHost}/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(cleaned)}&gsrlimit=1` +
      `&prop=pageimages&pithumbsize=800&format=json&origin=*`;

    const searchRes = await fetch(searchUrl);
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      const pages = searchData.query?.pages;
      if (pages) {
        const firstPage = Object.values(pages);
        if (firstPage?.thumbnail?.source) {
          return firstPage.thumbnail.source;
        }
      }
    }

    return null; // Tells ui.js to use your local images/ folder!
  } catch {
    return null;
  }
}


