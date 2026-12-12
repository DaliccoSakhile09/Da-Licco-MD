const axios = require('axios');
module.exports = {
  name: 'currency',
  alias: ['curr', 'exchange', 'zar', 'calc', 'calculator', 'math', 'define', 'meaning', 'def'],
  category: 'tools',
  desc: 'Currency + Calc + Define in one',
  async execute({ reply, args, command }) {
    // ===== CALC =====
    if (['calc', 'calculator', 'math'].includes(command)) {
      const expr = args.slice(1).join(' ');
      if (!expr) return reply('🧮 Usage: `.calc 100*5+200`\n\nTry .help for more info.');
      if (!/^[0-9+\-*/().% ]+$/.test(expr)) return reply('❌ Only numbers and + - * / ( ) allowed.');
      try {
        const result = Function(`"use strict"; return (${expr})`)();
        return reply(`🧮 *CALC | G4S*\n\n${expr} = ${result}\n\nTry .help for more info.`);
      } catch { return reply('❌ Wrong math. Example: `.calc 100*5`'); }
    }
    // ===== DEFINE =====
    if (['define', 'meaning', 'def'].includes(command)) {
      const word = args[1];
      if (!word) return reply('📖 Usage: `.define hustle`\n\nTry .help for more info.');
      try {
        const res = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 15000 });
        const def = res.data?.[0]?.meanings?.[0]?.definitions?.[0]?.definition;
        const example = res.data?.[0]?.meanings?.[0]?.definitions?.[0]?.example;
        if (!def) return reply('❌ Word not found.');
        return reply(`📖 *DEFINE | G4S*\n\nWord: ${word}\nMeaning: ${def}\n${example ? `Example: ${example}` : ''}\n\nTry .help for more info.`);
      } catch { return reply('❌ Word not found, try another word.'); }
    }
    // ===== CURRENCY (default) =====
    const amount = parseFloat(args[1]);
    const from = (args[2] || 'USD').toUpperCase();
    const to = (args[4] || 'ZAR').toUpperCase();
    if (!amount || !from) return reply('💱 Usage: `.currency 100 USD to ZAR`\n\nTry .help for more info.');
    try {
      const res = await axios.get(`https://open.er-api.com/v6/latest/${from}`, { timeout: 15000 });
      const rate = res.data?.rates?.[to];
      if (!rate) return reply('❌ Currency not found. Try USD, ZAR, EUR, GBP');
      const result = (amount * rate).toFixed(2);
      return reply(`💱 *CURRENCY | G4S*\n\n${amount} ${from} = ${result} ${to}\nRate: 1 ${from} = ${rate} ${to}\n\nTry .help for more info.`);
    } catch { return reply('❌ Currency API busy, try again.'); }
  }
};
