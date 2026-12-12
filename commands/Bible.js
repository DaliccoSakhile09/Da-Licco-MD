const axios = require('axios');
const fs = require('fs');
const path = require('path');

// ===== KING MOVE: OFFLINE BIBLE - 30 VERSES, WORKS WITH NO INTERNET =====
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
  { ref: 'Micah 6:8', text: 'Act justly and love mercy and walk humbly with your God.' },
];

module.exports = {
  name: 'bible',
  alias: ['verse', 'scripture', 'wordofgod', 'dailyverse'],
  category: 'life',
  desc: 'Bible - verse, lookup, daily - OFFLINE FIRST',
  async execute({ reply, args, command }) {
    const query = args.slice(1).join(' ').trim();

    // ===== DAILY VERSE - Same verse for whole day, SA time =====
    const getDaily = () => {
      const day = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
      let hash = 0;
      for (let i = 0; i < day.length; i++) hash = (hash * 31 + day.charCodeAt(i)) % 1000;
      return OFFLINE_VERSES[hash % OFFLINE_VERSES.length];
    };

    // .verse / .bible with NO query = daily verse
    if (!query || ['daily', 'today', 'morning'].includes(query.toLowerCase())) {
      const v = getDaily();
      return reply(`📖 *DAILY VERSE | G4S*\n\n"${v.text}"\n\n— ${v.ref}\n\n🙏 Share this to bless someone in Durban, Joburg, Cape Town, Richards Bay today.\n\nTry: .bible John 3:16\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`);
    }

    // .bible random
    if (['random', 'rand'].includes(query.toLowerCase())) {
      const v = OFFLINE_VERSES[Math.floor(Math.random() * OFFLINE_VERSES.length)];
      return reply(`📖 *BIBLE | G4S - RANDOM*\n\n"${v.text}"\n\n— ${v.ref}\n\nTry .help for more info.`);
    }

    // ===== LOOKUP: .bible John 3:16 =====
    const ref = query;

    // ===== CACHE =====
    const cacheFile = path.join(__dirname, '../bible-cache.json');
    let cache = {};
    try { cache = JSON.parse(fs.readFileSync(cacheFile)); } catch {}
    if (cache[ref.toLowerCase()]) return reply(cache[ref.toLowerCase()]);
    const saveCache = (txt) => { try { cache[ref.toLowerCase()] = txt; fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2)); } catch {} };

    // ===== API LAYER 1: bible-api.com - no key, free =====
    try {
      const r = await axios.get(`https://bible-api.com/${encodeURIComponent(ref)}?translation=web`, { timeout: 10000 });
      if (r.data?.text) {
        const txt = `📖 *BIBLE | G4S*\n\n"${r.data.text.trim()}"\n\n— ${r.data.reference} (${r.data.translation_name || 'WEB'})\n\nTry: .bible Psalm 23:1\nTry .help for more info.\n\n> _Powered by Da Licco x G4S_`;
        saveCache(txt); return reply(txt);
      }
    } catch {}

    // ===== API LAYER 2: bolls.life - no key =====
    try {
      // bolls needs book/chapter/verse split, try simple parse
      const m = ref.match(/([1-3]?\s?[A-Za-z]+)\s+(\d+):(\d+)/);
      if (m) {
        const book = m[1].trim();
        const ch = m[2], vs = m[3];
        const r2 = await axios.get(`https://bolls.life/get-text/WEB/${book}/${ch}/${vs}/`, { timeout: 10000 });
        const text = r2.data?.[0]?.text || r2.data?.text;
        if (text) {
          const txt = `📖 *BIBLE | G4S*\n\n"${text.replace(/<[^>]*>/g, '').trim()}"\n\n— ${ref.toUpperCase()} (WEB)\n\nTry .help for more info.`;
          saveCache(txt); return reply(txt);
        }
      }
    } catch {}

    // ===== OFFLINE FALLBACK - NEVER FAIL =====
    const found = OFFLINE_VERSES.find(v => v.ref.toLowerCase() === ref.toLowerCase());
    if (found) {
      const txt = `📖 *BIBLE | G4S*\n\n"${found.text}"\n\n— ${found.ref}\n\n💡 Offline verse - internet busy, but God never busy.\n\nTry .help for more info.`;
      saveCache(txt); return reply(txt);
    }

    return reply(`📖 *BIBLE | G4S*\n\nCould not find "${ref}" right now.\n\nTry like this:\n.bible John 3:16\n.bible Psalm 23:1\n.bible Jeremiah 29:11\n.bible (no text) = Daily Verse\n\nTry .help for more info.`);
  }
}; 
