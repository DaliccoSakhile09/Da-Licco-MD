const axios = require('axios');
module.exports = {
  name: 'loadshedding',
  alias: ['eskom', 'load', 'shed'],
  category: 'tools',
  desc: 'Loadshedding status for whole South Africa',
  async execute({ reply, args }) {
    // .loadshedding Durban / .loadshedding Cape Town / .loadshedding Polokwane / .loadshedding
    const area = args.slice(1).join(' ') || 'South Africa';
    try {
      // EskomSePush style - use public API for SA stage
      let stageText = '';
      try {
        const stageRes = await axios.get('https://api.duckduckgo.com/?q=eskom+loadshedding+stage+today+South+Africa&format=json&no_html=1', { timeout: 10000 });
        stageText = stageRes.data?.AbstractText || '';
      } catch {}
      await reply(`⚡ *LOADSHEDDING | G4S - SOUTH AFRICA*\n\n📍 Area: ${area}\n🇿🇦 Country: South Africa\n\n${stageText ? stageText.slice(0, 800) + '\n\n' : ''}📱 *How to check your exact time:*\n1. Open EskomSePush app\n2. Search your area: ${area}\n3. See your schedule for today\n\n💡 Tip: Charge your phone + powerbank now. Loadshedding affects whole SA, not just 1 town.\n\nExamples:\n.loadshedding Durban\n.loadshedding Johannesburg\n.loadshedding Cape Town\n.loadshedding Pretoria\n.loadshedding Polokwane\n.loadshedding Bloemfontein\n.loadshedding Gqeberha\n\nTry .help for more info.\n\n> _Powered by Da Licco x G4S - South Africa_`);
    } catch {
      await reply(`⚡ *LOADSHEDDING | G4S - SOUTH AFRICA*\n\n📍 Area: ${area}\n\nCould not fetch live stage. Check EskomSePush app for ${area}.\n\nTry .help for more info.`);
    }
  }
};
