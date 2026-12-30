const axios = require('axios');

/**
 * Translation APIs, in order:
 * 1. Google Translate (gtx) - same engine as Android and Gboard
 *    https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl={lang}&dt=t&q={text}
 * 2. Lingva Translate - Google Translate proxy
 *    https://lingva.ml/api/v1/auto/{lang}/{text}
 * 3. Lingva mirror
 *    https://translate.plausibility.cloud/api/v1/auto/{lang}/{text}
 * 4. MyMemory - free, no key
 *    https://api.mymemory.translated.net/get?q={text}&langpair=en|{lang}
 */

const cache = new Map();

const LANGUAGES = {
  english: 'en', zulu: 'zu', xhosa: 'xh', afrikaans: 'af',
  sotho: 'st', tswana: 'tn', venda: 've', tsonga: 'ts',
  swazi: 'ss', ndebele: 'nr', french: 'fr', spanish: 'es',
  portuguese: 'pt', german: 'de', arabic: 'ar', hindi: 'hi',
  urdu: 'ur', italian: 'it', dutch: 'nl', russian: 'ru',
  chinese: 'zh-CN', japanese: 'ja', korean: 'ko', swahili: 'sw'
};

async function translateText(text, target) {
  const key = `${target}:${text.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);

  const q = encodeURIComponent(text);
  const providers = [
    async () => {
      const { data } = await axios.get(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${target}&dt=t&q=${q}`,
        { timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } }
      );
      return data?.[0]?.map((segment) => segment[0]).join('');
    },
    async () => {
      const { data } = await axios.get(
        `https://lingva.ml/api/v1/auto/${target}/${q}`,
        { timeout: 8000 }
      );
      return data?.translation;
    },
    async () => {
      const { data } = await axios.get(
        `https://translate.plausibility.cloud/api/v1/auto/${target}/${q}`,
        { timeout: 8000 }
      );
      return data?.translation;
    },
    async () => {
      const { data } = await axios.get(
        `https://api.mymemory.translated.net/get?q=${q}&langpair=en|${target}`,
        { timeout: 8000 }
      );
      return data?.responseData?.translatedText;
    }
  ];

  for (const provider of providers) {
    try {
      const result = String((await provider()) || '').trim();
      if (result && !/INVALID|QUERY LENGTH|MYMEMORY WARNING/i.test(result)) {
        if (cache.size >= 300) cache.delete(cache.keys().next().value);
        cache.set(key, result);
        return result;
      }
    } catch (error) {
      console.log('Translate provider failed:', error.response?.status || error.message);
    }
  }
  return null;
}

module.exports = {
  name: 'translate',
  alias: ['tr', 'trans'],
  description: 'Translate text into another language',
  category: 'tools',

  async execute({ reply, args, m }) {
    const input =
      args[0] && ['translate', 'tr', 'trans'].includes(args[0].toLowerCase())
        ? args.slice(1)
        : args;

    const quoted =
      m?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const text =
      input.slice(1).join(' ').trim() ||
      quoted?.conversation ||
      quoted?.extendedTextMessage?.text ||
      '';

    const target = (LANGUAGES[input[0]?.toLowerCase()] || input[0] || '')
      .toLowerCase();

    if (!target || !text || !/^[a-z]{2,3}(-[a-z]{2})?$/i.test(target)) return;

    const translated = await translateText(text, target);
    if (!translated) return reply('Weak connection, try again later');

    return reply(
      `🌍 *Translation*\n\n` +
      `*Original:* ${text}\n` +
      `*${target.toUpperCase()}:* ${translated}`
    );
  }
};
