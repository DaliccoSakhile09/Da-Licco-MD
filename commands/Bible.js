const axios = require('axios');
const fs = require('fs');
const path = require('path');

// ===== OFFLINE BIBLE - 30 VERSES, WORKS WITH NO INTERNET =====
const OFFLINE_VERSES = [
  { ref: 'John 3:16', text: 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.' },
  { ref: 'Psalm 23:1', text: 'The Lord is my shepherd, I lack nothing.' },
  { ref: 'Jeremiah 29:11', text: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.' },
  { ref: 'Philippians 4:13', text: 'I can do all this through him who gives me strength.' },
  { ref: 'Romans 8:28', text: 'And we know that in all things God works for the good of those who love him.' },
  { ref: 'Isaiah 41:10', text: 'So do not fear, for I am with you; do not be dismayed, for I am your God. I will strengthen you and help you; I will uphold you with my righteous right hand.' },
  { ref: 'Proverbs 3:5', text: 'Trust in the Lord with all your heart and lean not on your own understanding.' },
  { ref: 'Psalm 46:1', text: 'God is our refuge and strength, an ever-present help in trouble.' },
  { ref: 'Matthew 5:16', text: 'Let your light shine before others, that they may see your good deeds and glorify your Father in heaven.' },
  { ref: 'Joshua 1:9', text: 'Be strong and courageous, because the Lord your God will be with you wherever you go.' },
  { ref: 'Psalm 37:4', text: 'Take delight in the Lord, and he will give you the desires of your heart.' },
  { ref: '1 Corinthians 13:4', text: 'Love is patient, love is kind. It does not envy, it does not boast, it is not proud.' },
  { ref: 'Romans 10:9', text: 'If you declare with your mouth, Jesus is Lord, and believe in your heart that God raised him from the dead, you will be saved.' },
  { ref: 'Matthew 11:28', text: 'Come to me, all you who are weary and burdened, and I will give you rest.' },
  { ref: 'Psalm 119:105', text: 'Your word is a lamp for my feet, a light on my path.' },
  { ref: '2 Timothy 1:7', text: 'For the Spirit God gave us does not make us timid, but gives us power, love and self-discipline.' },
  { ref: 'Hebrews 11:1', text: 'Now faith is confidence in what we hope for and assurance about what we do not see.' },
  { ref: 'Psalm 27:1', text: 'The Lord is my light and my salvation - whom shall I fear?' },
  { ref: 'Isaiah 40:31', text: 'But those who hope in the Lord will renew their strength. They will soar on wings like eagles.' },
  { ref: 'Matthew 6:33', text: 'But seek first his kingdom and his righteousness, and all these things will be given to you as well.' },
  { ref: 'Psalm 121:1-2', text: 'I lift up my eyes to the mountains - where does my help come from? My help comes from the Lord, the Maker of heaven and earth.' },
  { ref: 'John 14:6', text: 'Jesus answered, I am the way and the truth and the life. No one comes to the Father except through me.' },
  { ref: 'Romans 15:13', text: 'May the God of hope fill you with all joy and peace as you trust in him.' },
  { ref: 'Proverbs 18:10', text: 'The name of the Lord is a fortified tower; the righteous run to it and are safe.' },
  { ref: 'Galatians 5:22', text: 'But the fruit of the Spirit is love, joy, peace, forbearance, kindness, goodness, faithfulness.' },
  { ref: 'Psalm 34:18', text: 'The Lord is close to the brokenhearted and saves those who are crushed in spirit.' },
  { ref: 'Lamentations 3:22-23', text: 'Because of the Lord’s great love we are not consumed, for his compassions never fail. They are new every morning; great is your faithfulness.' },
  { ref: 'Ephesians 2:8', text: 'For it is by grace you have been saved, through faith - and this is not from yourselves, it is the gift of God.' },
  { ref: 'Psalm 91:1', text: 'Whoever dwells in the shelter of the Most High will rest in the shadow of the Almighty.' },
  { ref: 'Micah 6:8', text: 'Act justly and love mercy and walk humbly with your God.' }
];

// Book order = bolls.life book number (Genesis = 1, John = 43, Revelation = 66)
const BOOKS = [
  'genesis', 'exodus', 'leviticus', 'numbers', 'deuteronomy', 'joshua',
  'judges', 'ruth', '1 samuel', '2 samuel', '1 kings', '2 kings',
  '1 chronicles', '2 chronicles', 'ezra', 'nehemiah', 'esther', 'job',
  'psalm', 'proverbs', 'ecclesiastes', 'song of solomon', 'isaiah',
  'jeremiah', 'lamentations', 'ezekiel', 'daniel', 'hosea', 'joel',
  'amos', 'obadiah', 'jonah', 'micah', 'nahum', 'habakkuk', 'zephaniah',
  'haggai', 'zechariah', 'malachi', 'matthew', 'mark', 'luke', 'john',
  'acts', 'romans', '1 corinthians', '2 corinthians', 'galatians',
  'ephesians', 'philippians', 'colossians', '1 thessalonians',
  '2 thessalonians', '1 timothy', '2 timothy', 'titus', 'philemon',
  'hebrews', 'james', '1 peter', '2 peter', '1 john', '2 john', '3 john',
  'jude', 'revelation'
];

const BOOK_ALIASES = {
  psalms: 'psalm', ps: 'psalm', psa: 'psalm',
  song: 'song of solomon', songs: 'song of solomon',
  rev: 'revelation', gen: 'genesis', ex: 'exodus',
  matt: 'matthew', jn: 'john', rom: 'romans',
  prov: 'proverbs', isa: 'isaiah', jer: 'jeremiah',
  phil: 'philippians', heb: 'hebrews', jas: 'james'
};

const COMMANDS = ['bible', 'verse', 'scripture', 'wordofgod', 'dailyverse'];

function normalizeRef(ref) {
  return String(ref).toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^([1-3])([a-z])/, '$1 $2')   // 1corinthians -> 1 corinthians
    .replace(/([a-z])(\d)/, '$1 $2')       // john3:16 -> john 3:16
    .replace(/\bpsalms\b/, 'psalm')
    .trim();
}

function titleRef(ref) {
  return ref.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

module.exports = {
  name: 'bible',
  alias: ['verse', 'scripture', 'wordofgod', 'dailyverse'],
  category: 'life',
  description: 'Bible - daily verse, random verse, verse lookup',

  async execute({ reply, args, body, text }) {
    // Works whether handler passes body, text, or args with/without command.
    // Old bug: args.slice(1) removed the book name, e.g. John 3:16 -> 3:16
    let query = '';
    const raw = String(body || text || '').trim();
    if (raw) {
      const first = raw.split(/\s+/)[0].replace(/^\./, '').toLowerCase();
      query = COMMANDS.includes(first)
        ? raw.replace(/^\.?\w+\s*/, '').trim()
        : raw;
    } else if (Array.isArray(args)) {
      const a = [...args];
      if (COMMANDS.includes(String(a[0] || '').replace(/^\./, '').toLowerCase())) a.shift();
      query = a.join(' ').trim();
    }
    const lower = query.toLowerCase();

    const format = (verseText, ref, version = '') =>
      `📖 *BIBLE | G4S*\n\n"${String(verseText).replace(/\s+/g, ' ').trim()}"\n\n— ${ref}${version ? ` (${version})` : ''}\n\n> _Powered by Da Licco x G4S_`;

    // Daily verse, same all day, South Africa time
    if (!query || ['daily', 'today', 'morning'].includes(lower)) {
      const day = new Date().toLocaleDateString('en-CA', {
        timeZone: 'Africa/Johannesburg'
      });
      let hash = 0;
      for (const c of day) hash = (hash * 31 + c.charCodeAt(0)) % 1000;
      const v = OFFLINE_VERSES[hash % OFFLINE_VERSES.length];
      return reply(
        `📖 *DAILY VERSE | G4S*\n\n"${v.text}"\n\n— ${v.ref}\n\n` +
        `🙏 Share this to bless someone today.\n\n> _Powered by Da Licco x G4S_`
      );
    }

    if (['random', 'rand'].includes(lower)) {
      const v = OFFLINE_VERSES[Math.floor(Math.random() * OFFLINE_VERSES.length)];
      return reply(format(v.text, v.ref));
    }

    // Verse lookup, e.g. John 3:16, Psalm 23:1-6, 1 Corinthians 13:4
    const ref = normalizeRef(query);

    const cacheFile = path.join(__dirname, '../bible-cache.json');
    let cache = {};
    try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch {}
    if (cache[ref]) return reply(cache[ref]);
    const saveCache = (txt) => {
      try {
        cache[ref] = txt;
        fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
      } catch {}
    };

    // API 1: bible-api.com, no key
    try {
      const r = await axios.get(
        `https://bible-api.com/${encodeURIComponent(ref)}?translation=web`,
        { timeout: 10000, headers: { 'User-Agent': 'DaLicco-MD' } }
      );
      if (r.data?.text) {
        const txt = format(r.data.text, r.data.reference || titleRef(ref), 'WEB');
        saveCache(txt);
        return reply(txt);
      }
    } catch (e) {
      console.log('bible-api:', e.response?.status || e.message);
    }

    // API 2: bolls.life, needs book NUMBER + chapter, verse picked from list
    // Old bug: /get-text/WEB/John/3/16/ never works, correct: /get-text/WEB/43/3/
    try {
      const m = ref.match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
      if (m) {
        const bookName = BOOK_ALIASES[m[1]] || m[1];
        const bookId = BOOKS.indexOf(bookName) + 1;
        if (bookId > 0) {
          const r = await axios.get(
            `https://bolls.life/get-text/WEB/${bookId}/${m[2]}/`,
            { timeout: 10000, headers: { 'User-Agent': 'DaLicco-MD' } }
          );
          const fromVerse = Number(m[3]);
          const toVerse = Number(m[4] || m[3]);
          const verses = (Array.isArray(r.data) ? r.data : [])
            .filter((v) => v.verse >= fromVerse && v.verse <= toVerse)
            .map((v) => String(v.text).replace(/<[^>]*>/g, ''));
          if (verses.length) {
            const txt = format(verses.join(' '), titleRef(ref), 'WEB');
            saveCache(txt);
            return reply(txt);
          }
        }
      }
    } catch (e) {
      console.log('bolls:', e.response?.status || e.message);
    }

    // Offline fallback, never fail
    const found = OFFLINE_VERSES.find((v) => normalizeRef(v.ref) === ref);
    if (found) return reply(format(found.text, found.ref));

    return reply(
      `📖 *BIBLE | G4S*\n\nCould not find "${query}".\n\nTry:\n` +
      `.bible John 3:16\n.bible Psalm 23:1-6\n.bible Genesis 1:1\n.bible random`
    );
  }
};
