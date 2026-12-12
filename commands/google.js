const axios = require('axios');

module.exports = {
  name: 'google',
  alias: ['search', 'g', 'goog'],
  async execute({ sock, from, m, reply, body }) {
    const query = body.trim().split(' ').slice(1).join(' ').trim();
    if (!query) return reply('🔍 What should I search bro?\nExample: `.google Da Licco G4S` or `.search who is best in KZN`');

    await reply('🔍 Searching Google... G4S...');

    try {
      // 1. Try DuckDuckGo Instant Answer - free, no key, works like Google
      let answer = null;
      try {
        const ddg = await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`, { timeout: 15000 });
        if (ddg.data?.AbstractText) answer = ddg.data.AbstractText;
        if (!answer && ddg.data?.RelatedTopics?.[0]?.Text) answer = ddg.data.RelatedTopics[0].Text;
      } catch(e){ console.log('DDG failed:', e.message); }

      // 2. Fallback - Wikipedia - also free, no key
      if (!answer) {
        try {
          const wiki = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, { timeout: 15000 });
          if (wiki.data?.extract) answer = wiki.data.extract;
        } catch(e){ console.log('Wiki failed:', e.message); }
      }

      // 3. Last fallback - use AI to answer like Google would
      if (!answer) {
        try {
          const ai = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Answer this search query briefly in 2-3 sentences, funny SA style: ' + query)}?model=mistral`, { timeout: 20000 });
          if (ai.data && typeof ai.data === 'string' && ai.data.length > 10) answer = ai.data;
        } catch(e){ console.log('AI search fallback failed:', e.message); }
      }

      if (!answer) return reply('❌ Google found nothing bro, try different words.');

      await sock.sendMessage(from, {
        text: `🔍 *GOOGLE SEARCH | G4S*\n\n*Query:* ${query}\n\n${answer.slice(0, 1500)}\n\n> Powered by Da Licco x G4S 👑`
      }, { quoted: m });

    } catch (e) {
      console.log('Google error:', e.message);
      await reply('❌ Google is busy, try again.');
    }
  }
};
