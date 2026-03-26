// WeatherAPI configuration – replace with your own key from https://www.weatherapi.com/my/
const API_KEY = '102493afb6464ac3b1e45207262603';
const BASE = 'https://api.weatherapi.com/v1';

let unit = 'metric'; // metric = °C, imperial = °F
let currentCity = '';

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const errorMsg = document.getElementById('errorMsg');
const skeleton = document.getElementById('skeleton');
const mainCard = document.getElementById('mainCard');
const forecastCard = document.getElementById('forecastCard');
const celsiusBtn = document.getElementById('celsiusBtn');
const fahrenheitBtn = document.getElementById('fahrenheitBtn');

// Unit toggle
celsiusBtn.addEventListener('click', () => {
  if (unit === 'metric') return;
  unit = 'metric';
  celsiusBtn.classList.add('active');
  fahrenheitBtn.classList.remove('active');
  if (currentCity) fetchWeather(currentCity);
});

fahrenheitBtn.addEventListener('click', () => {
  if (unit === 'imperial') return;
  unit = 'imperial';
  fahrenheitBtn.classList.add('active');
  celsiusBtn.classList.remove('active');
  if (currentCity) fetchWeather(currentCity);
});

// Search
searchBtn.addEventListener('click', () => {
  const city = searchInput.value.trim();
  if (city) fetchWeather(city);
});

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const city = searchInput.value.trim();
    if (city) fetchWeather(city);
  }
});

// Geolocation
locationBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return showError('Geolocation is not supported.');
  locationBtn.textContent = 'Detecting...';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locationBtn.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg> Use my location`;
      fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
    },
    () => {
      locationBtn.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg> Use my location`;
      showError('Unable to get location. Please allow access.');
    }
  );
});

// Fetch by city name
async function fetchWeather(city) {
  showSkeleton();
  hideError();
  try {
    const url = `${BASE}/forecast.json?key=${API_KEY}&q=${encodeURIComponent(city)}&days=5&aqi=no&alerts=no`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.error) throw new Error(data.error.message);

    currentCity = city;
    searchInput.value = city;
    renderCurrent(data);
    renderForecast(data);
  } catch (err) {
    hideSkeleton();
    showError(err.message.includes('No matching location') ? 'City not found.' : `Error: ${err.message}`);
  }
}

// Fetch by coordinates
async function fetchWeatherByCoords(lat, lon) {
  showSkeleton();
  hideError();
  try {
    const url = `${BASE}/forecast.json?key=${API_KEY}&q=${lat},${lon}&days=5&aqi=no&alerts=no`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.error) throw new Error(data.error.message);

    currentCity = data.location.name;
    searchInput.value = data.location.name;
    renderCurrent(data);
    renderForecast(data);
  } catch (err) {
    hideSkeleton();
    showError(`Error: ${err.message}`);
  }
}

// Render current weather
function renderCurrent(data) {
  hideSkeleton();

  const location = data.location;
  const current = data.current;
  const unitSymbol = unit === 'metric' ? '°C' : '°F';
  const windUnit = unit === 'metric' ? 'kph' : 'mph';

  const temp = unit === 'metric' ? current.temp_c : current.temp_f;
  const feelsLike = unit === 'metric' ? current.feelslike_c : current.feelslike_f;
  const wind = unit === 'metric' ? current.wind_kph : current.wind_mph;

  document.getElementById('cityName').textContent = location.name;
  document.getElementById('cityMeta').textContent = `${location.country} · ${location.lat.toFixed(2)}°N, ${Math.abs(location.lon).toFixed(2)}°${location.lon < 0 ? 'W' : 'E'}`;

  // Weather icon
  const iconUrl = `https:${current.condition.icon}`;
  const weatherIconDiv = document.getElementById('weatherIcon');
  weatherIconDiv.innerHTML = `<img src="${iconUrl}" alt="${current.condition.text}" class="weather-icon-img">`;

  document.getElementById('tempValue').textContent = `${Math.round(temp)}${unitSymbol}`;
  document.getElementById('feelsLike').textContent = `Feels like ${Math.round(feelsLike)}${unitSymbol}`;
  document.getElementById('conditionText').textContent = current.condition.text;
  document.getElementById('humidity').textContent = `${current.humidity}%`;
  document.getElementById('wind').textContent = `${Math.round(wind)} ${windUnit}`;
  document.getElementById('visibility').textContent = `${(current.vis_km).toFixed(1)} km`;
  document.getElementById('pressure').textContent = `${current.pressure_mb} hPa`;

  const localTimeStr = location.localtime;
  const [datePart, timePart] = localTimeStr.split(' ');
  document.getElementById('localTime').textContent = timePart;
  document.getElementById('localDate').textContent = datePart;

  mainCard.classList.add('show');
}

// Render 5-day forecast
function renderForecast(data) {
  const unitSymbol = unit === 'metric' ? '°C' : '°F';
  const forecastDays = data.forecast.forecastday;
  const container = document.getElementById('forecastList');
  container.innerHTML = '';

  const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });

  forecastDays.forEach(day => {
    const dayDate = day.date;
    const maxTemp = unit === 'metric' ? day.day.maxtemp_c : day.day.maxtemp_f;
    const minTemp = unit === 'metric' ? day.day.mintemp_c : day.day.mintemp_f;
    const iconUrl = `https:${day.day.condition.icon}`;
    const desc = day.day.condition.text;
    const dayLabel = dayDate === todayDate ? 'Today' : new Date(dayDate).toLocaleDateString('en-US', { weekday: 'short' });

    container.innerHTML += `
      <div class="forecast-item">
        <span class="f-day">${dayLabel}</span>
        <span class="f-icon"><img src="${iconUrl}" alt="${desc}" class="forecast-icon-img"></span>
        <span class="f-desc">${desc}</span>
        <span class="f-temps">
          <span class="hi">${Math.round(maxTemp)}${unitSymbol}</span>
          <span class="lo">${Math.round(minTemp)}${unitSymbol}</span>
        </span>
      </div>`;
  });

  forecastCard.classList.add('show');
}

// UI helpers
function showSkeleton() {
  skeleton.classList.add('show');
  mainCard.classList.remove('show');
  forecastCard.classList.remove('show');
}

function hideSkeleton() {
  skeleton.classList.remove('show');
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.add('show');
}

function hideError() {
  errorMsg.classList.remove('show');
}

// Load default city
fetchWeather('Manila');