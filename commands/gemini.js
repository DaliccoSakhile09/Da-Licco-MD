const axios = require('axios');

module.exports = {
  name: 'gemini',
  alias: [],
  async execute({ reply, args }) {
    const q = args.slice(1).join(' ');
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

    // --- 2. NORMAL GEMINI MODE ---
    try {
      const prompt = `You are DA-LICCO MD in Gemini mode, a WhatsApp bot created by Da licco Sakhile (username dalicco_sakhile1). You are Google Gemini style: smart, short, friendly, helpful. User question: ${q}`;
      const res = await axios.get('https://text.pollinations.ai/' + encodeURIComponent(prompt));
      await reply(res.data);
    } catch (e) {
      await reply('Gemini is busy, try again ❌');
    }
  }
};
