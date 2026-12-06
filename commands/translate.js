const axios = require('axios');

module.exports = {
  name: 'translate',
  alias: ['tr', 'trans'],
  async execute({ reply, args }) {
    // Usage: .tr zu Hello how are you?
    //        .tr en Sawubona
    //        .tr french Hello
    let target = args[0];
    let text = args.slice(1).join(' ');

    if (!target || !text) {
      return reply(
        'Use it like this:\n' +
        '.tr zu Hello how are you?\n' +
        '.tr en Sawubona\n' +
        '.tr french I love you\n\n' +
        'Languages: en, zu, xh, af, st, fr, es, pt, de, ar'
      );
    }

    // Convert full name to code
    const langs = { english: 'en', zulu: 'zu', xhosa: 'xh', afrikaans: 'af', sotho: 'st', french: 'fr', spanish: 'es', portuguese: 'pt', german: 'de', arabic: 'ar' };
    target = (langs[target.toLowerCase()] || target).toLowerCase();

    await reply('🌍 Translating...');
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/translate?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(target)}`, { timeout: 60000 });
      const data = res.data;

      const translated = data?.result?.translated || data?.result?.translation || data?.result || data?.translated || data?.translation || data?.data;

      if (!translated || typeof translated !== 'string') {
        console.log('TRANSLATE raw:', JSON.stringify(data).slice(0,800));
        return reply('Translate failed ❌ Try again');
      }

      await reply(`🌍 *${text}*\n➡️ *${translated}*\n\nLang: ${target.toUpperCase()}`);
    } catch (e) {
      console.log('TRANSLATE error:', e.message);
      await reply('Translate is busy, try again ❌');
    }
  }
};
