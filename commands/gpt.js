const axios = require('axios');

module.exports = {
  name: 'gpt',
  alias: ['ai', 'chatgpt'],
  async execute({ reply, args }) {
    let q = args.join(' ');
    if (q.toLowerCase().startsWith('gpt ')) q = q.slice(4);
    if (q.toLowerCase().startsWith('ai ')) q = q.slice(3);
    q = q.trim();
    if (!q) return reply('Ask me something: .gpt who is the owner?');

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

    // --- 2. NORMAL GPT - YOUR API ---
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/gpt?q=${encodeURIComponent(q)}`, { timeout: 60000 });
      
      const answer = res.data?.result?.response || res.data?.result?.answer || res.data?.result || res.data?.response || res.data?.answer || res.data?.data || res.data;
      
      if (!answer || typeof answer !== 'string') {
        console.log('GPT raw:', JSON.stringify(res.data).slice(0,500));
        return reply('GPT is busy, try again ❌');
      }
      
      await reply(answer);
    } catch (e) {
      console.log('GPT error:', e.message);
      await reply('GPT is busy, try again ❌');
    }
  }
};
