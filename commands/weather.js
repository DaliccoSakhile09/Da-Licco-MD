const axios = require('axios');

module.exports = {
  name: 'weather',
  alias: ['temp'],
  async execute({ reply, args }) {
    const city = args.slice(1).join(' ').trim() || 'Durban';

    // ===== KING FIX: SA TOWNS EXACT - NO GUESSING =====
    const SA_TOWNS = {
      'richards bay': { lat: -28.78, lon: 32.03, name: 'Richards Bay' },
      'durban': { lat: -29.85, lon: 31.02, name: 'Durban' },
      'stanger': { lat: -29.33, lon: 31.29, name: 'Stanger' },
      'kwadukuza': { lat: -29.33, lon: 31.29, name: 'KwaDukuza (Stanger)' },
      'empangeni': { lat: -28.76, lon: 31.89, name: 'Empangeni' },
      'pietermaritzburg': { lat: -29.60, lon: 30.38, name: 'Pietermaritzburg' },
      'johannesburg': { lat: -26.20, lon: 28.04, name: 'Johannesburg' },
      'joburg': { lat: -26.20, lon: 28.04, name: 'Johannesburg' },
      'cape town': { lat: -33.92, lon: 18.42, name: 'Cape Town' },
      'pretoria': { lat: -25.74, lon: 28.18, name: 'Pretoria' },
      'newcastle': { lat: -27.74, lon: 29.93, name: 'Newcastle' },
      'polokwane': { lat: -23.90, lon: 29.44, name: 'Polokwane' },
      'bloemfontein': { lat: -29.12, lon: 26.21, name: 'Bloemfontein' },
      'port elizabeth': { lat: -33.96, lon: 25.60, name: 'Port Elizabeth' },
      'gqeberha': { lat: -33.96, lon: 25.60, name: 'Gqeberha' },
      'east london': { lat: -33.01, lon: 27.91, name: 'East London' },
      'nelspruit': { lat: -25.47, lon: 30.96, name: 'Nelspruit' },
      'mbombela': { lat: -25.47, lon: 30.96, name: 'Mbombela' },
      'kimberley': { lat: -28.73, lon: 24.76, name: 'Kimberley' },
      'rustenburg': { lat: -25.66, lon: 27.24, name: 'Rustenburg' },
      'soweto': { lat: -26.26, lon: 27.86, name: 'Soweto' },
      'eshowe': { lat: -28.89, lon: 31.44, name: 'Eshowe' },
      'mtubatuba': { lat: -28.41, lon: 32.19, name: 'Mtubatuba' },
      'hluhluwe': { lat: -27.94, lon: 32.27, name: 'Hluhluwe' },
      'ulundi': { lat: -28.30, lon: 31.41, name: 'Ulundi' },
      'vryheid': { lat: -27.76, lon: 30.79, name: 'Vryheid' },
      'ladysmith': { lat: -28.55, lon: 29.78, name: 'Ladysmith' },
      'margate': { lat: -30.86, lon: 30.37, name: 'Margate' },
      'port shepstone': { lat: -30.74, lon: 30.44, name: 'Port Shepstone' },
      'ballito': { lat: -29.53, lon: 31.21, name: 'Ballito' },
      'umhlanga': { lat: -29.72, lon: 31.08, name: 'Umhlanga' },
      'verulam': { lat: -29.63, lon: 31.04, name: 'Verulam' },
      'tongaat': { lat: -29.57, lon: 31.12, name: 'Tongaat' },
    };

    const key = city.toLowerCase();

    // 1. TRY OPEN-METEO FIRST - EXACT PLACE
    try {
      let lat, lon, displayName = city;

      if (SA_TOWNS[key]) {
        lat = SA_TOWNS[key].lat; lon = SA_TOWNS[key].lon; displayName = SA_TOWNS[key].name;
      } else {
        // Geocode - find EXACT match, not nearest
        const g = await axios.get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`, { timeout: 8000 });
        const results = g.data?.results || [];
        // Pick exact name match first, else first in South Africa, else first
        const exact = results.find(r => r.name.toLowerCase() === key);
        const inSA = results.find(r => r.country_code === 'ZA' || r.country === 'South Africa');
        const pick = exact || inSA || results[0];
        if (pick) { lat = pick.latitude; lon = pick.longitude; displayName = pick.name + (pick.admin1 ? ', ' + pick.admin1 : '') + ', ' + (pick.country || 'South Africa'); }
      }

      if (lat) {
        const w = await axios.get(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Africa%2FJohannesburg&forecast_days=3`, { timeout: 10000 });
        const cur = w.data?.current;
        const daily = w.data?.daily;
        if (cur) {
          const codes = { 0: '☀️ Clear', 1: '🌤️ Mainly Clear', 2: '⛅ Partly Cloudy', 3: '☁️ Overcast', 45: '🌫️ Fog', 48: '🌫️ Fog', 51: '🌧️ Light Drizzle', 61: '🌧️ Rain', 63: '🌧️ Rain', 65: '🌧️ Heavy Rain', 71: '❄️ Snow', 80: '🌧️ Showers', 95: '⛈️ Thunderstorm', 96: '⛈️ Thunder + Hail' };
          const cond = codes[cur.weather_code] || '🌦️ Mixed';
          return await reply(
            `🌤️ *WEATHER - ${displayName}*\n\n` +
            `${cond}\n` +
            `🌡️ Temp: ${cur.temperature_2m}°C (feels like ${cur.apparent_temperature}°C)\n` +
            `💧 Humidity: ${cur.relative_humidity_2m}%\n` +
            `💨 Wind: ${cur.wind_speed_10m} km/h\n` +
            `🌧️ Rain: ${cur.precipitation}mm\n\n` +
            `📅 *Next 3 Days:*\n` +
            `Today: ${daily.temperature_2m_min[0]}°C - ${daily.temperature_2m_max[0]}°C | Rain ${daily.precipitation_probability_max[0] || 0}%\n` +
            `Tomorrow: ${daily.temperature_2m_min[1]}°C - ${daily.temperature_2m_max[1]}°C | Rain ${daily.precipitation_probability_max[1] || 0}%\n` +
            `Day 3: ${daily.temperature_2m_min[2]}°C - ${daily.temperature_2m_max[2]}°C | Rain ${daily.precipitation_probability_max[2] || 0}%\n\n` +
            `— DA-LICCO MD | G4S 👑`
          );
        }
      }
    } catch {}

    // 2. FALLBACK: YOUR OLD wttr.in - BUT SHOW TYPED CITY, NOT nearest_area
    try {
      const res = await axios.get(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, { timeout: 10000 });
      const c = res.data.current_condition[0];
      await reply(
        `🌤️ *WEATHER - ${city}*\n\n` +
        `🌡️ Temp: ${c.temp_C}°C (feels like ${c.FeelsLikeC}°C)\n` +
        `☁️ Condition: ${c.weatherDesc[0].value}\n` +
        `💧 Humidity: ${c.humidity}%\n` +
        `💨 Wind: ${c.windspeedKmph} km/h\n` +
        `👁️ Visibility: ${c.visibility} km\n\n` +
        `— DA-LICCO MD`
      );
    } catch (e) {
      await reply('Could not get weather, try again ❌');
    }
  }
};
