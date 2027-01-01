const axios = require('axios');

function audioType(buf) {
  if (!buf || buf.length < 10000) return null;
  if (buf.slice(0, 3).toString() === 'ID3') return 'audio/mpeg';
  if (buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0) return 'audio/mpeg'; // MP3 frame
  if (buf.slice(4, 8).toString() === 'ftyp') return 'audio/mp4'; // M4A
  if (buf.slice(0, 4).toString() === 'OggS') return 'audio/ogg';
  return null;
}

function findAudioUrl(obj, seen = new Set()) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return null;
  seen.add(obj);
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string' && v.startsWith('http') &&
        (/\.mp3|\.m4a/i.test(v) || /download|audio|mp3|dl_url|link/i.test(k)) &&
        !/thumbnail|cover|image|\.jpg|\.png|\.webp|youtube\.com\/watch/i.test(k + v)) return v;
  }
  for (const v of Object.values(obj)) {
    const f = findAudioUrl(v, seen);
    if (f) return f;
  }
  return null;
}

module.exports = {
  name: 'play',
  alias: ['song', 'music', 'play2'],
  category: 'download',
  desc: 'Download song from YouTube',
  async execute({ sock, from, m, reply, args }) {
    let query = (Array.isArray(args) ? args.join(' ') : '').trim()
      .replace(/^\.?(play|song|music|play2)\s+/i, '');
    if (!query) return reply('🎵 Usage: *.play <song name>*\nExample: .play Central Cee Doja');

    await reply('🔍 Searching... *' + query + '*');

    let video = null;
    const direct = (query.match(/https?:\/\/[^\s]+/) || [])[0];
    if (direct && /youtube\.com|youtu\.be/.test(direct)) {
      video = { url: direct, title: 'Song', thumbnail: null };
      try {
        const o = await axios.get('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(direct), { timeout: 10000 });
        video.title = o.data.title;
        video.thumbnail = o.data.thumbnail_url;
      } catch {}
    } else {
      try {
        const yts = require('yt-search');
        const search = await yts(query);
        if (search.videos?.length) video = search.videos[0];
      } catch (e) { console.log('yts failed:', e.message); }
    }
    if (!video) return reply('❌ Song not found. Try artist + song name.');

    await reply(`⬇️ Downloading: *${video.title}*\nPlease wait...`);

    const enc = encodeURIComponent(video.url);
    const dlApis = [
      // NEW first
      `https://ytdl-neww.vercel.app/api/v3/ytmp3?url=${enc}`,
      `https://ytdl-neww.vercel.app/api/v2/ytmp3?url=${enc}`,
      `https://btch-downloader-api-green.vercel.app/api/download/youtube?url=${enc}`,
      `https://freeapi.pro/api/alldl?url=${enc}`,
      // OLD fallback
      `https://api.siputzx.my.id/api/d/ytmp3?url=${enc}`,
      `https://api.vreden.my.id/api/ytmp3?url=${enc}`,
      `https://apis.davidcyriltech.my.id/youtube/mp3?url=${enc}`,
      `https://api.ryzendesu.vip/api/downloader/ytmp3?url=${enc}`,
      `https://delirius-apiofc.vercel.app/download/ytmp3?url=${enc}`,
      `https://api.nekolabs.web.id/downloader/youtube/audio?url=${enc}`,
    ];

    let audioBuffer = null, mime = 'audio/mpeg';

    for (const api of dlApis) {
      try {
        const dl = await axios.get(api, { timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } });
        const audioUrl = findAudioUrl(dl.data);
        if (!audioUrl) { console.log('No audio url:', api); continue; }

        const file = await axios.get(audioUrl, {
          responseType: 'arraybuffer', timeout: 90000,
          maxContentLength: 25 * 1024 * 1024,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        const buf = Buffer.from(file.data);
        const type = audioType(buf);
        console.log('API:', api.split('/')[2], 'size:', buf.length, 'type:', type);
        if (!type) continue;

        audioBuffer = buf; mime = type;
        break;
      } catch (e) { console.log('DL api failed:', api, e.message); }
    }

    if (!audioBuffer) return reply('❌ Download failed. All APIs gave broken audio. Try again in 1 min.');

    if (video.thumbnail) {
      await sock.sendMessage(from, { image: { url: video.thumbnail }, caption: `🎵 *${video.title}*\n\n> Powered by Da-Licco MD 👑` }, { quoted: m }).catch(() => {});
    }
    await sock.sendMessage(from, {
      audio: audioBuffer,
      mimetype: mime,
      fileName: video.title.replace(/[^\w\s]/gi, '') + (mime === 'audio/mp4' ? '.m4a' : '.mp3')
    }, { quoted: m });
  }
};
