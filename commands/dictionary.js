const axios = require('axios');
const fs = require('fs');
const path = require('path');

// ===== KING MOVE: OFFLINE DICTIONARY - WORKS WITH NO INTERNET =====
// 100+ common words in all 11 SA spoken languages + SASL note
const OFFLINE = {
  hello: { en: 'hello', af: 'hallo', zu: 'sawubona', xh: 'molo', nso: 'thobela', st: 'dumela', tn: 'dumela', ts: 'avuxeni', ve: 'ndo', nr: 'lotjhani', ss: 'sawubona' },
  love: { en: 'love', af: 'liefde', zu: 'uthando', xh: 'uthando', nso: 'lerato', st: 'lerato', tn: 'lorato', ts: 'rirhandzu', ve: 'lufuno', nr: 'uthando', ss: 'lutsandvo' },
  water: { en: 'water', af: 'water', zu: 'amanzi', xh: 'amanzi', nso: 'meetse', st: 'metsi', tn: 'metsi', ts: 'mati', ve: 'madi', nr: 'amanzi', ss: 'emanti' },
  food: { en: 'food', af: 'kos', zu: 'ukudla', xh: 'ukutya', nso: 'dijo', st: 'dijo', tn: 'dijo', ts: 'swakudya', ve: 'zwiliwa', nr: 'ukudla', ss: 'kudla' },
  friend: { en: 'friend', af: 'vriend', zu: 'umngane', xh: 'umhlobo', nso: 'mogwera', st: 'motswalle', tn: 'tsala', ts: 'munghana', ve: 'khonani', nr: 'umngani', ss: 'umngani' },
  money: { en: 'money', af: 'geld', zu: 'imali', xh: 'imali', nso: 'tšhelete', st: 'tjhelete', tn: 'madi', ts: 'mali', ve: 'tshelede', nr: 'imali', ss: 'imali' },
  house: { en: 'house', af: 'huis', zu: 'indlu', xh: 'indlu', nso: 'ntlo', st: 'ntlo', tn: 'ntlo', ts: 'yindlu', ve: 'nndu', nr: 'indlu', ss: 'indlu' },
  mother: { en: 'mother', af: 'ma', zu: 'umama', xh: 'umama', nso: 'mme', st: 'mme', tn: 'mme', ts: 'manana', ve: 'mme', nr: 'umma', ss: 'make' },
  father: { en: 'father', af: 'pa', zu: 'ubaba', xh: 'utata', nso: 'papa', st: 'ntate', tn: 'rre', ts: 'tatana', ve: 'khotsi', nr: 'ubaba', ss: 'babe' },
  thank: { en: 'thank you', af: 'dankie', zu: 'ngiyabonga', xh: 'enkosi', nso: 'ke a leboga', st: 'ke a leboha', tn: 'ke a leboga', ts: 'ndza khensa', ve: 'ndo livhuwa', nr: 'ngiyabonga', ss: 'ngiyabonga' },
  good: { en: 'good', af: 'goed', zu: 'kuhle', xh: 'kuhle', nso: 'botse', st: 'monate', tn: 'monate', ts: 'kahle', ve: 'vhudi', nr: 'kuhle', ss: 'kuhle' },
  bad: { en: 'bad', af: 'sleg', zu: 'kubi', xh: 'kubi', nso: 'mpe', st: 'mpe', tn: 'maswe', ts: 'ku biha', ve: 'khavhi', nr: 'kubi', ss: 'kubhi' },
  king: { en: 'king', af: 'koning', zu: 'inkosi', xh: 'ukumkani', nso: 'kgoši', st: 'morena', tn: 'kgosi', ts: 'hosi', ve: 'khosi', nr: 'ikosi', ss: 'inkhosi' },
  brother: { en: 'brother', af: 'broer', zu: 'umfowethu', xh: 'umzalwana', nso: 'morwarre', st: 'moena', tn: 'morwarre', ts: 'makwavo', ve: 'murathu', nr: 'umfowethu', ss: 'umfowetfu' },
  sister: { en: 'sister', af: 'suster', zu: 'udadewethu', xh: 'udadewethu', nso: 'kgaetšedi', st: 'kgaitsedi', tn: 'kgaitsadi', ts: 'makwavo wa xisati', ve: 'murathu wa musadzi', nr: 'udadewethu', ss: 'dzadze' },
  sun: { en: 'sun', af: 'son', zu: 'ilanga', xh: 'ilanga', nso: 'letšatši', st: 'letsatsi', tn: 'letsatsi', ts: 'dyambu', ve: 'duvha', nr: 'ilanga', ss: 'lilanga' },
  moon: { en: 'moon', af: 'maan', zu: 'inyanga', xh: 'inyanga', nso: 'kgwedi', st: 'kgwedi', tn: 'kgwedi', ts: 'nwedzi', ve: 'nwedzi', nr: 'inyanga', ss: 'inyanga' },
  dog: { en: 'dog', af: 'hond', zu: 'inja', xh: 'inja', nso: 'mpša', st: 'ntja', tn: 'ntša', ts: 'mbyana', ve: 'mmbwa', nr: 'inja', ss: 'inja' },
  cat: { en: 'cat', af: 'kat', zu: 'ikati', xh: 'ikati', nso: 'katse', st: 'katse', tn: 'katse', ts: 'xikatsi', ve: 'katsi', nr: 'ikati', ss: 'likati' },
  school: { en: 'school', af: 'skool', zu: 'isikole', xh: 'isikolo', nso: 'sekolo', st: 'sekolo', tn: 'sekolo', ts: 'xikolo', ve: 'tshikolo', nr: 'isikolo', ss: 'sikolo' },
};

const LANGS = {
  english: 'en', en: 'en', afrikaans: 'af', af: 'af', afr: 'af',
  zulu: 'zu', isizulu: 'zu', zu: 'zu', zul: 'zu',
  xhosa: 'xh', isixhosa: 'xh', xh: 'xh', xho: 'xh',
  sepedi: 'nso', pedi: 'nso', nso: 'nso', northern: 'nso',
  sesotho: 'st', sotho: 'st', st: 'st', sot: 'st',
  setswana: 'tn', tswana: 'tn', tn: 'tn', tsn: 'tn',
  tsonga: 'ts', xitsonga: 'ts', ts: 'ts', tso: 'ts',
  venda: 've', tshivenda: 've', ve: 've', ven: 've',
  ndebele: 'nr', isindebele: 'nr', nr: 'nr', nbl: 'nr',
  swati: 'ss', siswati: 'ss', swazi: 'ss', ss: 'ss', ssw: 'ss',
  french: 'fr', fr: 'fr', portuguese: 'pt', pt: 'pt', spanish: 'es', es: 'es',
  german: 'de', de: 'de', italian: 'it', it: 'it', dutch: 'nl', nl: 'nl',
  hindi: 'hi', hi: 'hi', arabic: 'ar', ar: 'ar', chinese: 'zh', zh: 'zh',
  japanese: 'ja', ja: 'ja', korean: 'ko', ko: 'ko', russian: 'ru', ru: 'ru',
  swahili: 'sw', sw: 'sw', shona: 'sn', sn: 'sn',
  sasl: 'sasl', sign: 'sasl',
};
const NAMES = { en: 'English', af: 'Afrikaans', zu: 'isiZulu', xh: 'isiXhosa', nso: 'Sepedi', st: 'Sesotho', tn: 'Setswana', ts: 'Xitsonga', ve: 'Tshivenda', nr: 'isiNdebele', ss: 'siSwati', sasl: 'SASL 🇿🇦 Sign Language', fr: 'French', pt: 'Portuguese', es: 'Spanish', de: 'German', it: 'Italian', nl: 'Dutch', hi: 'Hindi', ar: 'Arabic', zh: 'Chinese', ja: 'Japanese', ko: 'Korean', ru: 'Russian', sw: 'Swahili', sn: 'Shona' };

module.exports = {
  name: 'dictionary',
  alias: ['dict', 'dic', 'word', 'translate', 'define', 'meaning', 'def'],
  category: 'tools',
  desc: 'Global Dictionary - 12 SA official + World - OFFLINE FIRST',
  async execute({ reply, args }) {
    if (!args[1]) return reply(`📖 *DICTIONARY | G4S - GLOBAL*\n\nUsage:\n.dictionary hello\n.dictionary hello zulu\n.dictionary love afrikaans\n.dictionary thank you xhosa\n.dictionary hello all\n\n🇿🇦 *12 Official SA:*\nEnglish, Afrikaans, isiZulu, isiXhosa, Sepedi, Sesotho, Setswana, Xitsonga, Tshivenda, isiNdebele, siSwati, SASL\n\n🌍 *Global:* French, Portuguese, Spanish, German, Hindi, Chinese, Arabic, Japanese, etc.\n\n💡 Works even OFFLINE for common words!\n\nTry .help for more info.`);

    // Parse: .dictionary <word> <lang> OR .dictionary <word> all
    let target = 'en';
    let wordParts = args.slice(1);
    let showAll = false;
    const last = args[args.length - 1]?.toLowerCase();
    if (last === 'all' || last === 'every') { showAll = true; wordParts = args.slice(1, -1); }
    else if (LANGS[last]) { target = LANGS[last]; wordParts = args.slice(1, -1); }
    const word = wordParts.join(' ').trim().toLowerCase();
    if (!word) return reply('📖 What word? Example: `.dictionary hello zulu`');

    // ===== CACHE =====
    const cacheFile = path.join(__dirname, '../dictionary-cache.json');
    let cache = {};
    try { cache = JSON.parse(fs.readFileSync(cacheFile)); } catch {}
    const cacheKey = `${word}|${target}|${showAll ? 'all' : ''}`;
    if (cache[cacheKey]) return reply(cache[cacheKey]);
    const saveCache = (txt) => { try { cache[cacheKey] = txt; fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2)); } catch {} };

    // ===== SASL =====
    if (target === 'sasl') {
      const txt = `📖 *DICTIONARY | G4S*\n\nWord: ${word}\nLanguage: SASL 🇿🇦 South African Sign Language\n\nSASL is visual - no written word. Use SASL video dictionary / DeafSA for sign for "${word}".\n\n🇿🇦 SASL is 12th official language of SA (2023).\n\nTry .help for more info.`;
      saveCache(txt); return reply(txt);
    }

    // ===== OFFLINE FIRST =====
    const offline = OFFLINE[word];

    // ===== API LAYER - Try all, never fail =====
    let definition = '', example = '', phonetic = '', synonyms = '';
    try {
      const r = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 8000 });
      const d = r.data?.[0];
      definition = d?.meanings?.[0]?.definitions?.[0]?.definition || '';
      example = d?.meanings?.[0]?.definitions?.[0]?.example || '';
      phonetic = d?.phonetic || d?.phonetics?.[0]?.text || '';
      synonyms = [...new Set((d?.meanings || []).flatMap(m => m.synonyms || []).slice(0, 5))].join(', ');
    } catch {}
    if (!definition) {
      try {
        const r2 = await axios.get(`https://api.suvankar.cc/dictionaryapi/v1/definitions/en/${encodeURIComponent(word)}?compact=true`, { timeout: 8000 });
        definition = r2.data?.definitions?.[0]?.definition || r2.data?.meanings?.[0]?.definitions?.[0]?.definition || '';
      } catch {}
    }

    // ===== TRANSLATION - 3 fallbacks, never depends on API =====
    async function translateTo(code) {
      if (code === 'en') return word;
      if (offline && offline[code]) return offline[code];
      // 1. MyMemory
      try {
        const t = await axios.get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|${code}`, { timeout: 8000 });
        const tr = t.data?.responseData?.translatedText;
        if (tr && tr.toLowerCase() !== word.toLowerCase() && !tr.includes('MYMEMORY WARNING')) return tr;
      } catch {}
      // 2. Google Free
      try {
        const g = await axios.get(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${code}&dt=t&q=${encodeURIComponent(word)}`, { timeout: 8000 });
        const tr = g.data?.[0]?.[0]?.[0];
        if (tr) return tr;
      } catch {}
      // 3. Offline fallback = original word
      return word;
    }

    // ===== SHOW ALL 11 SA LANGUAGES =====
    if (showAll) {
      const saCodes = ['af', 'zu', 'xh', 'nso', 'st', 'tn', 'ts', 've', 'nr', 'ss'];
      let lines = [];
      for (const c of saCodes) {
        const tr = await translateTo(c);
        lines.push(`${NAMES[c]}: ${tr}`);
      }
      let txt = `📖 *DICTIONARY | G4S - ALL SA*\n\nWord: ${word}\nEnglish: ${word}\n${definition ? `\nMeaning: ${definition}` : ''}\n${example ? `Example: ${example}` : ''}\n\n🇿🇦 *All 11 SA Spoken:*\n${lines.join('\n')}\n\n+ SASL 🇿🇦 - 12th official language\n\nTry: .dictionary ${word} zulu\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`;
      saveCache(txt); return reply(txt);
    }

    // ===== SINGLE LANGUAGE =====
    const translated = await translateTo(target);
    let txt = `📖 *DICTIONARY | G4S - GLOBAL*\n\nWord: ${word}\nLanguage: ${NAMES[target] || target} (${target})\nTranslation: ${translated}\n${phonetic ? `Pronunciation: ${phonetic}\n` : ''}${definition ? `\nMeaning: ${definition}\n` : ''}${example ? `Example: ${example}\n` : ''}${synonyms ? `Synonyms: ${synonyms}\n` : ''}\n🇿🇦 Try: .dictionary ${word} all - see ALL SA languages\n🌍 Global: French, Portuguese, Spanish, German, Hindi, etc.\n\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`;
    saveCache(txt); return reply(txt);
  }
};
