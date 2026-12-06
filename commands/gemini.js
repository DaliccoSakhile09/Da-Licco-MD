const axios = require('axios');

module.exports = {
  name: 'gemini',
  alias: [],
  async execute({ reply, args }) {
    let q = args.join(' ');
    if (q.toLowerCase().startsWith('gemini ')) q = q.slice(7);
    q = q.trim();
    if (!q) return reply('Ask me something: .gemini who is the owner?');

    const lower = q.toLowerCase();

    // --- 1. OWNER CHECK FIRST ---
    if (
      lower.includes('owner') ||
      lower.includes('creator') ||
      lower.includes('who made you') ||
      lower.includes('who created you') ||
      lower.includes('who is da licco') ||
      lower.includes('dev') ||
      lower.includes('your boss')
    ) {
      return reply(
        '👑 *Owner:* Da licco Sakhile\n' +
        '📱 *Username:* dalicco_sakhile1\n' +
        '🤖 *Bot:* DA-LICCO MD\n' +
        'I was created by him.'
      );
    }

    // --- 2. NORMAL GEMINI MODE - YOUR API ---
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/gemini?text=${encodeURIComponent(q)}`, { timeout: 60000 });
      
      // Your API can return different shapes, so we check all of them
      const answer = res.data?.result?.response || res.data?.result?.answer || res.data?.result || res.data?.response || res.data?.answer || res.data?.data || res.data;
      
      if (!answer || typeof answer !== 'string') {
        console.log('Gemini raw:', JSON.stringify(res.data).slice(0,500));
        return reply('Gemini is busy, try again ❌');
      }
      
      await reply(answer);
    } catch (e) {
      console.log('Gemini error:', e.message);
      await reply('Gemini is busy, try again ❌');
    }
  }
};
