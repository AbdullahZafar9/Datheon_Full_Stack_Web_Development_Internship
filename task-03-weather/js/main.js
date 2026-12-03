const API_KEY = "3c9db6d8cc8dae2f7c8e89864e59e71b";
const BASE = "https://api.openweathermap.org/data/2.5";

const form = document.querySelector("#search-form");
const cityInput = document.querySelector("#city");
const button = document.querySelector("#search-button");
const statusEl = document.querySelector("#status");
const result = document.querySelector("#result");
const forecastList = document.querySelector("#forecast");

let ticket = 0;

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  const mine = ++ticket;
  loadPair(
    mine,
    `Looking up ${city}…`,
    `${BASE}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`,
    `${BASE}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
  );
});

loadHere();

function loadHere() {
  const mine = ++ticket;
  if (!navigator.geolocation) {
    setStatus("error", "This browser cannot share your location. Search for a city.");
    return;
  }
  setStatus("loading", "Finding your location…");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (mine !== ticket) return;
      const { latitude, longitude } = position.coords;
      loadPair(
        mine,
        "Loading local weather…",
        `${BASE}/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`,
        `${BASE}/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
      );
    },
    () => {
      if (mine !== ticket) return;
      setStatus("error", "Location was blocked. Search for a city.");
    },
    { timeout: 10000, maximumAge: 600000 }
  );
}

async function loadPair(mine, label, currentUrl, forecastUrl) {
  setBusy(true);
  setStatus("loading", label);
  result.hidden = true;

  try {
    const [current, forecast] = await Promise.all([getJson(currentUrl), getJson(forecastUrl)]);
    if (mine !== ticket) return;
    renderCurrent(current);
    renderForecast(current, forecast);
    document.body.dataset.sky = skyFor(current);
    result.hidden = false;
    setStatus("", "");
  } catch (error) {
    if (mine !== ticket) return;
    document.body.dataset.sky = "idle";
    setStatus("error", messageFor(error));
  } finally {
    if (mine === ticket) setBusy(false);
  }
}

async function getJson(url) {
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("network");
  }
  if (response.status === 404) throw new Error("city");
  if (response.status === 401) throw new Error("key");
  if (!response.ok) throw new Error("api");
  return response.json();
}

function renderCurrent(data) {
  const weather = data.weather[0];
  const parts = dateParts(data.dt, data.timezone);
  document.querySelector("#place").textContent = `${data.name}, ${data.sys.country}`;
  document.querySelector("#temp").textContent = Math.round(data.main.temp);
  document.querySelector("#condition").textContent = weather.description;
  document.querySelector("#feels").textContent = `${Math.round(data.main.feels_like)}°C`;
  document.querySelector("#humidity").textContent = `${data.main.humidity}%`;
  document.querySelector("#wind").textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
  document.querySelector("#pressure").textContent = `${data.main.pressure} hPa`;

  const today = document.querySelector("#today");
  today.replaceChildren();
  const dayName = document.createElement("span");
  dayName.textContent = parts.weekdayLong;
  const dayDate = document.createElement("span");
  dayDate.textContent = `${parts.day} ${parts.month}`;
  today.append(dayName, dayDate);

  const icon = document.querySelector("#icon");
  icon.replaceChildren(weatherBadge(weather.icon, weather.description, "lg"));
}

function renderForecast(current, data) {
  const timezone = data.city.timezone;
  const todayKey = localDateKey(current.dt, timezone);
  const days = fiveDays(data.list, timezone, todayKey);
  forecastList.replaceChildren(
    ...days.map((day) => {
      const item = document.createElement("li");
      const name = document.createElement("p");
      name.className = "day";
      name.textContent = day.weekday;
      const date = document.createElement("p");
      date.className = "date";
      date.textContent = day.date;
      const icon = weatherBadge(day.icon, day.description, "sm");
      const high = document.createElement("p");
      high.className = "high";
      high.textContent = `${day.high}°`;
      const low = document.createElement("p");
      low.className = "low";
      low.textContent = `${day.low}°`;
      item.append(name, date, icon, high, low);
      return item;
    })
  );
}

function fiveDays(list, timezone, todayKey) {
  const groups = new Map();
  for (const item of list) {
    const key = localDateKey(item.dt, timezone);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  return [...groups.entries()].slice(0, 5).map(([key, items]) => {
    const noon = items.reduce((best, item) =>
      hourDistance(item, timezone) < hourDistance(best, timezone) ? item : best
    );
    const temps = items.map((item) => item.main.temp);
    const weather = noon.weather[0];
    const parts = dateParts(items[0].dt, timezone);
    return {
      weekday: key === todayKey ? "Today" : parts.weekday,
      date: `${parts.day} ${parts.month}`,
      high: Math.round(Math.max(...temps)),
      low: Math.round(Math.min(...temps)),
      icon: weather.icon,
      description: weather.description,
    };
  });
}

function localDateKey(unix, timezone) {
  return new Date((unix + timezone) * 1000).toISOString().slice(0, 10);
}

function hourDistance(item, timezone) {
  const hour = new Date((item.dt + timezone) * 1000).getUTCHours();
  return Math.abs(hour - 12);
}

function dateParts(unix, timezone) {
  const date = new Date((unix + timezone) * 1000);
  const format = (options) => date.toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
  return {
    weekday: format({ weekday: "short" }),
    weekdayLong: format({ weekday: "long" }),
    day: format({ day: "numeric" }),
    month: format({ month: "short" }),
  };
}

function skyFor(data) {
  const weather = data.weather[0];
  const main = weather.main;
  const hour = new Date((data.dt + data.timezone) * 1000).getUTCHours();
  const night = weather.icon.endsWith("n") || hour < 6 || hour >= 20;
  if (night) return "night";
  if (main === "Rain" || main === "Drizzle" || main === "Thunderstorm") return "rain";
  if (main === "Snow") return "snow";
  if (main === "Clear") return "clear";
  return "cloud";
}

function weatherBadge(code, label, size) {
  const kind = iconKind(code);
  const badge = document.createElement("span");
  badge.className = `badge badge-${size} badge-${kind}`;
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", label);
  badge.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${glyph(kind)}</svg>`;
  return badge;
}

function iconKind(code) {
  const night = code.endsWith("n");
  const group = code.slice(0, 2);
  if (group === "01") return night ? "moon" : "sun";
  if (group === "02") return night ? "moon-cloud" : "sun-cloud";
  if (group === "03" || group === "04") return night ? "cloud-night" : "cloud";
  if (group === "09" || group === "10") return night ? "rain-night" : "rain";
  if (group === "11") return "storm";
  if (group === "13") return "snow";
  return night ? "mist-night" : "mist";
}

function glyph(kind) {
  const sun = `<g fill="#fff6d8" stroke="#fff6d8" stroke-width="3" stroke-linecap="round"><circle cx="32" cy="32" r="10" stroke="none"/><path d="M32 8v7M32 49v7M8 32h7M49 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5"/></g>`;
  const moon = `<path fill="#f3e4a6" d="M40 12a18 18 0 1 0 13 31 15 15 0 1 1-13-31z"/>`;
  const cloud = `<g fill="currentColor"><circle cx="24" cy="36" r="9"/><circle cx="36" cy="30" r="12"/><circle cx="48" cy="36" r="8"/><rect x="18" y="34" width="36" height="12" rx="6"/></g>`;
  const whiteCloud = `<g fill="#fff"><circle cx="28" cy="40" r="8"/><circle cx="40" cy="34" r="10"/><circle cx="50" cy="40" r="7"/><rect x="22" y="38" width="32" height="11" rx="5"/></g>`;
  const drops = `<path fill="currentColor" d="M24 48c0 2.4 1.6 4 3.2 4s3.2-1.6 3.2-4c0-2.2-3.2-6-3.2-6s-3.2 3.8-3.2 6zm12 2c0 2 1.3 3.4 2.6 3.4s2.6-1.4 2.6-3.4c0-1.8-2.6-5-2.6-5s-2.6 3.2-2.6 5z"/>`;
  const bolt = `<path fill="currentColor" d="M34 30h8L30 52h6l-2 10 14-18h-8l6-14z"/>`;
  if (kind === "sun") return sun;
  if (kind === "moon") return moon;
  if (kind === "cloud" || kind === "cloud-night") return cloud;
  if (kind === "sun-cloud") {
    return `<g fill="#fff6d8" stroke="#fff6d8" stroke-width="2.4" stroke-linecap="round"><circle cx="24" cy="22" r="7" stroke="none"/><path d="M24 8v4M24 34v4M10 22h4M34 22h4M14 12l3 3M31 29l3 3M34 12l-3 3M17 29l-3 3"/></g>${whiteCloud}`;
  }
  if (kind === "moon-cloud") {
    return `<path fill="#f3e4a6" d="M30 12a12 12 0 1 0 9 21 10 10 0 1 1-9-21z"/>${whiteCloud}`;
  }
  if (kind === "rain" || kind === "rain-night") return `${whiteCloud}${drops}`;
  if (kind === "storm") return `${whiteCloud}${bolt}`;
  if (kind === "snow") {
    return `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M32 10v44M14 20l36 24M14 44l36-24"/><path d="M32 10l-4 6M32 10l4 6M32 54l-4-6M32 54l4-6M14 20l8 1M14 20l2 8M50 44l-8-1M50 44l-2-8M14 44l8-1M14 44l2-8M50 20l-8 1M50 20l-2 8"/></g>`;
  }
  return `<g stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M14 26h28M18 34h24M22 42h16"/></g>`;
}

function messageFor(error) {
  if (error.message === "city") return "That city was not found. Try another name.";
  if (error.message === "key") return "The weather key is not active yet. Wait a few minutes and search again.";
  if (error.message === "network") return "The weather service could not be reached. Check your connection.";
  return "The weather service did not respond. Try again in a moment.";
}

function setBusy(busy) {
  button.disabled = busy;
  cityInput.disabled = busy;
}

function setStatus(kind, text) {
  statusEl.hidden = !text;
  statusEl.dataset.kind = kind;
  statusEl.replaceChildren();
  if (!text) return;
  if (kind === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");
    statusEl.append(spinner);
  }
  const label = document.createElement("span");
  label.textContent = text;
  statusEl.append(label);
}
