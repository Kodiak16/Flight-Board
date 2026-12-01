let currentRenderedFlights = [];

function createFlightRowHTML(flight, index) {
  const altText = flight.onGround
    ? `<span class="flap status-ground flap-animate">ON GROUND</span>`
    : `<span class="flap flap-animate">${flight.altitude.toLocaleString()} FT</span>`;

  const rowClass = flight.onGround ? "flap-row grounded-row" : "flap-row";

  return `
    <div class="${rowClass}" style="animation-delay: ${index * 45}ms">
      <div class="cell flight"><span class="flap flap-animate">${flight.callsign}</span></div>
      <div class="cell airline"><span class="flap flap-animate">${flight.airline}</span></div>
      <div class="cell route">
        <span class="flap flap-animate">${flight.origin}</span>
        <span class="arrow">→</span>
        <button
          type="button"
          class="flap dest-btn flap-animate"
          data-callsign="${flight.callsign}"
          title="View destination postcard"
        >
          ${flight.dest}
        </button>
      </div>
      <div class="cell alt">${altText}</div>
      <div class="cell dist"><span class="flap flap-animate">${flight.distance.toFixed(1)} MI</span></div>
    </div>
  `;
}

function renderBoards(airborneFlights, groundedFlights, radius) {
  currentRenderedFlights = [...airborneFlights, ...groundedFlights];

  const airborneBoard = document.getElementById("airborne-board");
  const groundedBoard = document.getElementById("grounded-board");
  const drawerTitle = document.querySelector(".drawer-title");

  if (airborneFlights.length === 0) {
    airborneBoard.innerHTML = `
      <div class="empty-board-msg">
        NO AIRCRAFT IN ${radius} MI RADIUS — TRY EXPANDING RANGE
      </div>
    `;
  } else {
    airborneBoard.innerHTML = airborneFlights
      .map((flight, i) => createFlightRowHTML(flight, i))
      .join("");
  }

  drawerTitle.textContent = `▸ GROUNDED / TAXIING AIRCRAFT (${groundedFlights.length})`;

  if (groundedFlights.length === 0) {
    groundedBoard.innerHTML = `
      <div class="empty-board-msg">NO GROUNDED AIRCRAFT IN RANGE</div>
    `;
  } else {
    groundedBoard.innerHTML = groundedFlights
      .map((flight, i) => createFlightRowHTML(flight, i))
      .join("");
  }
}

function updateCompass(closestFlight, deviceHeading = 0) {
  const needle = document.getElementById("compass-needle");
  const tag = document.getElementById("compass-tag");

  if (!closestFlight) {
    needle.style.transform = `rotate(${-deviceHeading}deg)`;
    tag.textContent = "NO TARGET IN RANGE";
    return;
  }

  const cardinal = getCardinalDirection(closestFlight.bearing);
  const relativeAngle = (closestFlight.bearing - deviceHeading + 360) % 360;

  needle.style.transform = `rotate(${Math.round(relativeAngle)}deg)`;
  tag.textContent = `${closestFlight.callsign} • ${closestFlight.distance.toFixed(1)} MI ${cardinal}`;
}

async function openPostcard(callsign) {
  const flight = currentRenderedFlights.find((f) => f.callsign === callsign);
  if (!flight) return;

  const destCode = (flight.dest || "DEFAULT").toUpperCase();
  const cityName = flight.destCity || "Phoenix, Arizona";
  const country = flight.destCountry || "USA";

  const postcardImg = document.getElementById("postcard-img");
  const stampImg = document.getElementById("stamp-img");

  const localAirportImg = `images/${destCode}.jpg`;
  const localDefaultImg = "images/DEFAULT.jpg";

  const applyFallback = (imgEl) => {
    imgEl.onerror = () => {
      imgEl.onerror = null;
      imgEl.src = localDefaultImg;
    };
  };

  document.getElementById("postcard-city").textContent = cityName.toUpperCase();
  document.getElementById("stamp-code").textContent = destCode;
  document.getElementById("postmark-code").textContent = `${destCode} • ${country}`;
  document.getElementById("postcard-flight-note").textContent =
    `FLIGHT ${flight.callsign} • EN ROUTE FROM ${flight.origin}`;
  document.getElementById("postcard-weather").textContent = "FETCHING LIVE WEATHER...";

  const localTime = estimateLocalTimeFromLon(flight.destLon);
  document.getElementById("postcard-time").textContent = localTime;

  document.getElementById("postcard-modal").classList.remove("hidden");

  const [liveWeather, wikiImage] = await Promise.all([
    fetchDestinationWeather(flight.destLat, flight.destLon),
    fetchDestinationArt(cityName)
  ]);

  document.getElementById("postcard-weather").textContent = liveWeather;

  if (wikiImage) {
    postcardImg.onerror = () => {
      applyFallback(postcardImg);
      postcardImg.src = localAirportImg;
    };
    stampImg.onerror = () => {
      applyFallback(stampImg);
      stampImg.src = localAirportImg;
    };
    postcardImg.src = wikiImage;
    stampImg.src = wikiImage;
  } else {
    applyFallback(postcardImg);
    applyFallback(stampImg);
    postcardImg.src = localAirportImg;
    stampImg.src = localAirportImg;
  }
}

function estimateLocalTimeFromLon(lon) {
  if (typeof lon !== "number") {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date());
  }
  const offsetHours = Math.round(lon / 15);
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const destDate = new Date(utcMs + offsetHours * 3600000);

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(destDate) + " LOCAL";
}

function closePostcard() {
  document.getElementById("postcard-modal").classList.add("hidden");
}
