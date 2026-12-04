const axios = require('axios');

module.exports = {
  name: 'weather',
  alias: ['temp'],
  async execute({ reply, args }) {
    // Default to Durban if no city given
    const city = args.slice(1).join(' ') || 'Durban';

    try {
      const res = await axios.get(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      const c = res.data.current_condition[0];
      const area = res.data.nearest_area[0];

      await reply(
        `🌤️ *WEATHER - ${area.areaName[0].value}, ${area.country[0].value}*\n\n` +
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
