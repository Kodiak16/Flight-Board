let currentRadius = 25;
let userLocation = { ...DEFAULT_USER_LOCATION };
let deviceHeading = 0;
let closestAirborneFlight = null;

async function refreshRadarDisplay() {
  let baseFlights = [];

  try {
    // 1. Try fetching live overhead planes from your Cloudflare Worker
    const rawFlights = await fetchLiveFlights(
      userLocation.lat,
      userLocation.lon,
      currentRadius
    );

    // Attach exact distance and compass bearing to each live plane
    const withMath = rawFlights.map((flight) => {
      const distance = calculateDistanceMiles(
        userLocation.lat,
        userLocation.lon,
        flight.lat,
        flight.lon
      );
      const bearing = calculateBearing(
        userLocation.lat,
        userLocation.lon,
        flight.lat,
        flight.lon
      );
      return { ...flight, distance, bearing };
    });

    // Filter to selected radius & sort closest first
    const inRange = withMath
      .filter((f) => f.distance <= currentRadius)
      .sort((a, b) => a.distance - b.distance);

    // Enrich top 12 flights with real Airline & Route
    const topFlights = inRange.slice(0, 12);
    baseFlights = await Promise.all(
      topFlights.map(async (flight) => {
        const routeInfo = await fetchFlightRoute(flight.callsign);
        return { ...flight, ...routeInfo };
      })
    );
  } catch (err) {
    console.warn("Live radar temporarily rate-limited (429), using Phoenix backup flights:", err);

    // Seamless fallback to MOCK_FLIGHTS so buttons & postcards NEVER stop working!
    baseFlights = MOCK_FLIGHTS.map((flight) => {
      const distance = calculateDistanceMiles(
        userLocation.lat,
        userLocation.lon,
        flight.lat,
        flight.lon
      );
      const bearing = calculateBearing(
        userLocation.lat,
        userLocation.lon,
        flight.lat,
        flight.lon
      );
      const mockMeta = MOCK_DESTINATIONS[flight.dest] || {};
      return {
        ...flight,
        distance,
        bearing,
        destCity: mockMeta.city || "Phoenix, Arizona",
        destCountry: mockMeta.country || "USA"
      };
    })
      .filter((f) => f.distance <= currentRadius)
      .sort((a, b) => a.distance - b.distance);
  }

  // Split airborne vs. grounded aircraft and render
  const airborne = baseFlights.filter((f) => !f.onGround);
  const grounded = baseFlights.filter((f) => f.onGround);

  closestAirborneFlight = airborne.at(0) || null;

  renderBoards(airborne, grounded, currentRadius);
  updateCompass(closestAirborneFlight, deviceHeading);
}

async function enableLiveSensors() {
  const sensorBtn = document.getElementById("enable-sensors-btn");
  sensorBtn.textContent = "⌖ LOCATING...";

  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLocation = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        };
        sensorBtn.textContent = "✓ GPS LOCKED";
        sensorBtn.classList.add("locked");
        refreshRadarDisplay();
      },
      () => {
        sensorBtn.textContent = "⌖ USING PHX DEFAULT";
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  if (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function"
  ) {
    try {
      const response = await DeviceOrientationEvent.requestPermission();
      if (response === "granted") {
        window.addEventListener("deviceorientation", handleOrientation);
      }
    } catch (err) {
      console.warn("Compass permission not granted:", err);
    }
  } else {
    window.addEventListener("deviceorientation", handleOrientation);
  }
}

function handleOrientation(event) {
  if (typeof event.webkitCompassHeading === "number") {
    deviceHeading = event.webkitCompassHeading;
    updateCompass(closestAirborneFlight, deviceHeading);
  } else if (event.alpha !== null) {
    deviceHeading = 360 - event.alpha;
    updateCompass(closestAirborneFlight, deviceHeading);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const radiusButtons = document.querySelectorAll(".brass-btn");
  radiusButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      radiusButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentRadius = Number(btn.dataset.radius);
      refreshRadarDisplay();
    });
  });

  document
    .getElementById("enable-sensors-btn")
    .addEventListener("click", enableLiveSensors);

    const postcardImg = document.getElementById("postcard-img");
  const stampImg = document.getElementById("stamp-img");

  // Fade both images in the exact millisecond their new photo finishes loading
  postcardImg.addEventListener("load", () => {
    postcardImg.style.opacity = "1";
  });
  stampImg.addEventListener("load", () => {
    stampImg.style.opacity = "1";
  });

  document.querySelector(".brass-bezel").addEventListener("click", (e) => {
    const destBtn = e.target.closest(".dest-btn");
    if (!destBtn) return;

    // Hide old photo immediately before opening the new destination
    postcardImg.style.opacity = "0";
    stampImg.style.opacity = "0";
    openPostcard(destBtn.dataset.callsign);
  });


  const modal = document.getElementById("postcard-modal");
  document.getElementById("postcard-close").addEventListener("click", closePostcard);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closePostcard();
  });

  // Initial load + gentle 60-second refresh to avoid 429 rate limits
  refreshRadarDisplay();
  setInterval(refreshRadarDisplay, 60000);
});
