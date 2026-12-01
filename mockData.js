// Default Phoenix Sky Harbor reference point (used before live GPS is added)
const DEFAULT_USER_LOCATION = {
  lat: 33.4352,
  lon: -112.0101
};

// Realistic Phoenix-area sample flights at different distances (15 to 100 mi)
const MOCK_FLIGHTS = [
  {
    callsign: "AAL 1420",
    airline: "AMERICAN",
    origin: "PHX",
    dest: "DEN",
    altitude: 28400,
    onGround: false,
    lat: 33.505, // ~6.2 mi NE of PHX
    lon: -111.932
  },
  {
    callsign: "SWA 892",
    airline: "SOUTHWEST",
    origin: "PHX",
    dest: "SAN",
    altitude: 14100,
    onGround: false,
    lat: 33.368, // ~11.8 mi WSW
    lon: -112.198
  },
  {
    callsign: "DAL 519",
    airline: "DELTA",
    origin: "PHX",
    dest: "SEA",
    altitude: 34000,
    onGround: false,
    lat: 33.685, // ~19.4 mi NNW
    lon: -112.145
  },
  {
    callsign: "UAL 1744",
    airline: "UNITED",
    origin: "PHX",
    dest: "ORD",
    altitude: 37000,
    onGround: false,
    lat: 33.890, // ~38.5 mi NE (appears at 50 & 100 mi)
    lon: -111.580
  },
  {
    callsign: "JBU 412",
    airline: "JETBLUE",
    origin: "PHX",
    dest: "JFK",
    altitude: 39000,
    onGround: false,
    lat: 34.250, // ~76.2 mi NE (appears at 100 mi)
    lon: -111.120
  },
  {
    callsign: "SWA 2104",
    airline: "SOUTHWEST",
    origin: "PHX",
    dest: "LAS",
    altitude: 0,
    onGround: true,
    lat: 33.437,
    lon: -112.005
  },
  {
    callsign: "AAL 608",
    airline: "AMERICAN",
    origin: "PHX",
    dest: "ORD",
    altitude: 0,
    onGround: true,
    lat: 33.434,
    lon: -112.018
  }
];

// Postcard details for each destination
const MOCK_DESTINATIONS = {
  DEN: {
    city: "DENVER, CO",
    country: "USA",
    timezone: "America/Denver",
    weather: "46°F • CLEAR SKY",
    image: "https://wikimedia.org"
  },
  SAN: {
    city: "SAN DIEGO, CA",
    country: "USA",
    timezone: "America/Los_Angeles",
    weather: "68°F • COASTAL BREEZE",
    image: "https://wikimedia.org"
  },
  SEA: {
    city: "SEATTLE, WA",
    country: "USA",
    timezone: "America/Los_Angeles",
    weather: "51°F • LIGHT MIST",
    image: "https://wikimedia.org"
  },
  ORD: {
    city: "CHICAGO, IL",
    country: "USA",
    timezone: "America/Chicago",
    weather: "38°F • PARTLY CLOUDY",
    image: "https://wikimedia.org"
  },
  JFK: {
    city: "NEW YORK, NY",
    country: "USA",
    timezone: "America/New_York",
    weather: "44°F • CRISP & CLEAR",
    image: "https://wikimedia.org"
  },
  LAS: {
    city: "LAS VEGAS, NV",
    country: "USA",
    timezone: "America/Los_Angeles",
    weather: "64°F • CLEAR NIGHT",
    image: "https://wikimedia.org"
  }
};
