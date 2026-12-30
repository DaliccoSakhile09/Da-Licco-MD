const axios = require('axios');

function decode(text = '') {
  return text
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]*>/g, '').trim();
}

module.exports = {
  name: 'news',
  alias: ['sanews', 'sanew'],
  category: 'search',
  description: 'SA news for whole South Africa',

  async execute({ reply, args, body, text }) {
    // Works whether handler passes body, text, or args with/without command
    let q = '';
    const raw = String(body || text || '').trim();
    if (raw) {
      const first = raw.split(/\s+/)[0].replace(/^\./, '').toLowerCase();
      q = ['news', 'sanews', 'sanew'].includes(first)
        ? raw.replace(/^\.?\w+\s*/, '').trim() : raw;
    } else if (Array.isArray(args)) {
      const a = [...args];
      if (['news', 'sanews', 'sanew']
        .includes(String(a[0] || '').replace(/^\./, '').toLowerCase())) a.shift();
      q = a.join(' ').trim();
    }
    if (!q) q = 'South Africa';

    const searchQ = /south africa|sa\b/i.test(q) ? q : `${q} South Africa`;
    const url = 'https://news.google.com/rss/search?q=' +
      encodeURIComponent(searchQ) + '&hl=en-ZA&gl=ZA&ceid=ZA:en';

    try {
      const res = await axios.get(url, {
        timeout: 15000,
        headers: { 'User-Agent': 'Mozilla/5.0 DaLicco-MD' }
      });

      const items = [...String(res.data).matchAll(/<item>([\s\S]*?)<\/item>/g)]
        .slice(0, 5)
        .map((match, i) => {
          const item = match[1];
          const title = decode(item.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
          const link = decode(item.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
          const source = decode(item.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1]);
          const date = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1];
          const when = date
            ? new Date(date).toLocaleString('en-ZA', {
                timeZone: 'Africa/Johannesburg',
                day: 'numeric', month: 'short',
                hour: '2-digit', minute: '2-digit'
              }) : '';
          return `${i + 1}. *${title}*\n` +
                 `${source ? `🗞️ ${source}` : ''}${when ? ` • ${when}` : ''}\n${link}`;
        })
        .filter(Boolean);

      if (!items.length) return reply(`📰 No news found for "${q}" right now.`);

      return reply(
        `📰 *SA NEWS | G4S*\n\n🔍 ${q} | 🇿🇦 South Africa\n\n` +
        items.join('\n\n') +
        `\n\n> _Powered by Da Licco x G4S_`
      );
    } catch (e) {
      console.log('news:', e.response?.status || e.message);
      return reply('Weak connection, try again later');
    }
  }
};
