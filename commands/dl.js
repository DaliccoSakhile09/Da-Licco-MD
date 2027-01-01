module.exports = {
  name: 'dl',
  alias: ['download', 'aio'],
  description: 'Download TikTok/IG/FB/YT/X video',
  category: 'download',

  async execute({ sock, from, m, reply, args, body }) {
    let text = '';
    if (Array.isArray(args) && args.length > 1) text = args.slice(1).join(' ');
    else if (body) text = String(body).replace(/^\.?\w+\s*/, '');
    if (!text) text = m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || '';

    const url = (text.match(/https?:\/\/[^\s]+/) || [])[0];
    if (!url) return reply('Usage: .dl https://tiktok.com/...');

    const platform =
      /tiktok\.com/.test(url) ? 'tiktok' :
      /instagram\.com/.test(url) ? 'instagram' :
      /facebook\.com|fb\.watch/.test(url) ? 'facebook' :
      /youtube\.com|youtu\.be/.test(url) ? 'youtube' :
      /twitter\.com|x\.com/.test(url) ? 'twitter' :
      /pinterest\.|pin\.it/.test(url) ? 'pinterest' : 'aio';

    await reply('⏳ Downloading, trying servers...');

    const getJson = async (api, options = {}) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      try {
        const res = await fetch(api, { ...options, signal: ctrl.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
      } finally { clearTimeout(timer); }
    };

    // Find first mp4/video url anywhere in JSON
    const findVideo = (obj, seen = new Set()) => {
      if (!obj || typeof obj !== 'object' || seen.has(obj)) return null;
      seen.add(obj);
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === 'string' && /^https?:\/\//.test(v) &&
            (/\.mp4(\?|$)/i.test(v) || /video|download|play|hd|sd/i.test(k)) &&
            !/thumbnail|cover|image|jpg|png|webp/i.test(k + v)) return v;
      }
      for (const v of Object.values(obj)) {
        const found = findVideo(v, seen);
        if (found) return found;
      }
      return null;
    };

    const servers = [
      ['BTCH', () => getJson(
        `https://btch-downloader-api-green.vercel.app/api/download/${platform}?url=${encodeURIComponent(url)}`)],
      ['FreeApi', () => getJson(
        `https://freeapi.pro/api/alldl?url=${encodeURIComponent(url)}`)],
      ['ClipDrop', () => getJson('https://clipdrop-ten-sage.vercel.app/api/v1/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      })],
    ];

    for (const [name, run] of servers) {
      try {
        const data = await run();
        const video = findVideo(data);
        if (!video) { console.log(`dl ${name}: no video in response`); continue; }
        await sock.sendMessage(from, {
          video: { url: video },
          caption: `✅ Downloaded via ${name}\n> _Powered by Da Licco x G4S_`
        }, { quoted: m });
        return;
      } catch (e) {
        console.log(`dl ${name}:`, e.message);
      }
    }
    return reply('❌ All servers failed. Link private, or try again later.');
  }
};
