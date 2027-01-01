const axios = require('axios');

function audioType(buf) {
  if (!buf || buf.length < 10000) return null;
  if (buf.slice(0, 3).toString() === 'ID3') return 'audio/mpeg';
  if (buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0) return 'audio/mpeg';
  if (buf.slice(4, 8).toString() === 'ftyp') return 'audio/mp4';
  if (buf.slice(0, 4).toString() === 'OggS') return 'audio/ogg';
  return null;
}

function findDeep(obj, seen = new Set()) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return null;
  seen.add(obj);
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && v.startsWith('http') &&
        (/\.mp3|\.m4a/i.test(v) || /mp3|audio|download|dl_url/i.test(k)) &&
        !/thumbnail|cover|image|\.jpg|\.png|\.webp|youtube\.com\/watch/i.test(k + v)) return v;
  }
  for (const v of Object.values(obj)) {
    const f = findDeep(v, seen);
    if (f) return f;
  }
  return null;
}

async function packageAudio(url) {
  try {
    const { alldl } = require('rahad-all-downloader-v2');
    const r = await alldl(url, { audioOnly: true }).catch(() => alldl(url));
    const f = findDeep(r); if (f) return f;
  } catch (e) { console.log('rahad song:', e.message); }
  try {
    const btch = require('btch-downloader');
    const fn = btch.ytmp3 || btch.youtube;
    if (fn) { const f = findDeep(await fn(url)); if (f) return f; }
  } catch (e) { console.log('btch song:', e.message); }
  return null;
}

module.exports = {
  name: 'play',
  alias: ['music', 'mp3'],
  category: 'download',
  desc: 'Download song',
  async execute({ sock, from, m, reply, args, command }) {
    const query = args.slice(1).join(' ').trim();
    if (!query) return reply(`❌ Usage: .${command || 'play'} Central Cee Doja`);
    await reply('🔍 Searching... *' + query + '*');

    let video = null;
    if (/youtube\.com|youtu\.be/i.test(query)) {
      video = { url: query, title: 'YouTube Song', thumbnail: null };
      try {
        const o = await axios.get('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(query), { timeout: 10000 });
        video.title = o.data.title; video.thumbnail = o.data.thumbnail_url;
      } catch {}
    }
    if (!video) try {
      const yts = require('yt-search');
      const search = await yts(query);
      if (search.videos?.length) video = search.videos[0];
    } catch (e) { console.log('yts:', e.message); }
    if (!video) try {
      const res = await axios.get(`https://inv.nadeko.net/api/v1/search?q=${encodeURIComponent(query)}&type=video`, { timeout: 15000 });
      const v = res.data?.[0];
      if (v) video = { url: 'https://youtube.com/watch?v=' + v.videoId, title: v.title, thumbnail: v.videoThumbnails?.[0]?.url };
    } catch (e) { console.log('invidious:', e.message); }
    if (!video) return reply('❌ Song not found. Try artist + song name.');

    await reply(`⬇️ Downloading: *${video.title}*`);
    const enc = encodeURIComponent(video.url);
    const apis = [
      `https://ytdl-neww.vercel.app/api/v3/ytmp3?url=${enc}`,
      `https://ytdl-neww.vercel.app/api/v2/ytmp3?url=${enc}`,
      `https://btch-downloader-api-green.vercel.app/api/download/youtube?url=${enc}`,
      `https://freeapi.pro/api/alldl?url=${enc}`,
      `https://api.siputzx.my.id/api/d/ytmp3?url=${enc}`,
      `https://api.vreden.my.id/api/ytmp3?url=${enc}`,
      `https://apis.davidcyriltech.my.id/download/ytmp3?url=${enc}`,
      `https://delirius-apiofc.vercel.app/download/ytmp3?url=${enc}`,
      `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${enc}`,
    ];

    let audioBuffer = null, mime = 'audio/mpeg';
    const tryUrl = async (audioUrl, label) => {
      const file = await axios.get(audioUrl, {
        responseType: 'arraybuffer', timeout: 90000,
        maxContentLength: 25 * 1024 * 1024,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const buf = Buffer.from(file.data);
      const type = audioType(buf);
      console.log(label, 'size:', buf.length, 'type:', type);
      if (!type) return false;
      audioBuffer = buf; mime = type; return true;
    };

    for (const api of apis) {
      try {
        const dl = await axios.get(api, { timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } });
        const audioUrl = findDeep(dl.data);
        if (audioUrl && await tryUrl(audioUrl, api.split('/')[2])) break;
      } catch (e) { console.log('song api:', api.split('/')[2], e.response?.status || e.message); }
    }
    if (!audioBuffer) {
      const audioUrl = await packageAudio(video.url);
      if (audioUrl) await tryUrl(audioUrl, 'package').catch(e => console.log('package dl:', e.message));
    }
    if (!audioBuffer) return reply('❌ All servers failed, try again in 1 min');

    if (video.thumbnail) {
      await sock.sendMessage(from, {
        image: { url: video.thumbnail },
        caption: `╭─「 DA-LICCO MD 👑 」\n│ 🎵 *${video.title}*\n╰────────────────\n> Powered by DA-LICCO MD`
      }, { quoted: m }).catch(() => {});
    }
    await sock.sendMessage(from, {
      audio: audioBuffer,
      mimetype: mime,
      fileName: String(video.title).replace(/[^\w\s-]/g, '').trim() + (mime === 'audio/mp4' ? '.m4a' : '.mp3')
    }, { quoted: m });
  }
};
