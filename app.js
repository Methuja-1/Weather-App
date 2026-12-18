// JavaScript source code
const WEATHER_CODES = {
    0: ['Clear sky', '☀'],
    1: ['Mainly clear', '🌤'],
    2: ['Partly cloudy', '⛅'],
    3: ['Overcast', '☁'],
    45: ['Fog', '🌫'],
    48: ['Rime fog', '🌫'],
    51: ['Light drizzle', '🌦'],
    61: ['Light rain', '🌧'],
    63: ['Moderate rain', '🌧'],
    65: ['Heavy rain', '⛈'],
    80: ['Rain showers', '🌦'],
    95: ['Thunderstorm', '⛈'],
};

const statusMsg = document.getElementById('statusMsg');
const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
let hourlyChartInstance = null;

function showError(msg) {
    statusMsg.textContent = msg;
    statusMsg.classList.remove('hidden');
}

function clearError() {
    statusMsg.classList.add('hidden');
}

function decodeCode(code) {
    return WEATHER_CODES[code] || ['Variable', '🌡'];
}

function renderHourlyChart(times, temps) {
    const ctx = document.getElementById('hourlyChart').getContext('2d');
    const labels = times.slice(0, 24).map((t) => t.slice(11, 16));
    const values = temps.slice(0, 24);

    if (hourlyChartInstance) {
        hourlyChartInstance.destroy();
    }

    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

    hourlyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Temperature (°C)',
                    data: values,
                    borderColor: '#38bdf8',
                    backgroundColor: gradient,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 2.5,
                    pointHoverRadius: 5,
                    pointBackgroundColor: '#34d399',
                    pointBorderColor: '#0f172a',
                    pointBorderWidth: 1.5,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderWidth: 1,
                    titleColor: '#94a3b8',
                    bodyColor: '#f8fafc',
                    callbacks: {
                        label: (item) => `${item.parsed.y}°C`,
                    },
                },
            },
            scales: {
                x: {
                    grid: { color: 'rgba(148, 163, 184, 0.08)' },
                    ticks: {
                        color: '#94a3b8',
                        maxTicksLimit: 8,
                        font: { family: 'JetBrains Mono', size: 11 },
                    },
                },
                y: {
                    grid: { color: 'rgba(148, 163, 184, 0.08)' },
                    ticks: {
                        color: '#94a3b8',
                        callback: (val) => `${val}°`,
                        font: { family: 'JetBrains Mono', size: 11 },
                    },
                },
            },
        },
    });
}

async function fetchWeatherByCoords(lat, lon, label) {
    clearError();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch weather data.');
    const data = await res.json();

    const cur = data.current;
    const [cond, icon] = decodeCode(cur.weather_code);

    document.getElementById('placeLabel').textContent = `${icon} ${label}`;
    document.getElementById('tempVal').textContent = `${Math.round(cur.temperature_2m)}°`;
    document.getElementById('condLabel').textContent = cond;
    document.getElementById('feelsVal').textContent = `${Math.round(cur.apparent_temperature)}°`;
    document.getElementById('humidVal').textContent = `${cur.relative_humidity_2m}%`;
    document.getElementById('windVal').textContent = `${Math.round(cur.wind_speed_10m)} km/h`;
    document.getElementById('updatedAt').textContent = `Updated: ${new Date().toLocaleTimeString()}`;

    renderHourlyChart(data.hourly.time, data.hourly.temperature_2m);

    const grid = document.getElementById('forecastGrid');
    grid.innerHTML = data.daily.time.map((dateStr, i) => {
        const [dCond, dIcon] = decodeCode(data.daily.weather_code[i]);
        const maxT = Math.round(data.daily.temperature_2m_max[i]);
        const minT = Math.round(data.daily.temperature_2m_min[i]);
        const dayName = new Date(`${dateStr}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
        return `
      <div class="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 text-center space-y-1.5">
        <p class="text-xs font-semibold text-slate-400">${dayName}</p>
        <p class="text-2xl">${dIcon}</p>
        <p class="text-[11px] text-slate-400 truncate">${dCond}</p>
        <p class="font-mono text-sm font-bold text-white">${maxT}° <span class="text-slate-500 font-normal">${minT}°</span></p>
      </div>
    `;
    }).join('');
}

async function loadCity(city) {
    try {
        clearError();
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
        const geo = await geoRes.json();
        if (!geo.results || !geo.results.length) {
            showError(`City "${city}" not found.`);
            return;
        }
        const place = geo.results[0];
        const label = [place.name, place.country].filter(Boolean).join(', ');
        await fetchWeatherByCoords(place.latitude, place.longitude, label);
    } catch (err) {
        showError(err.message || 'Network error.');
    }
}

document.querySelectorAll('.city-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadCity(btn.dataset.city));
});

searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = cityInput.value.trim();
    if (val) loadCity(val);
});

loadCity('Colombo');