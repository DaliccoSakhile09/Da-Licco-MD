const axios = require('axios');

function isRealMp3(buf) {
  if (!buf || buf.length < 10000) return false;
  const head = buf.slice(0, 3).toString();
  if (head === 'ID3') return true;
  // MP3 frame sync
  return buf[0] === 0xFF && (buf[1] & 0xE0) === 0xE0;
}

module.exports = {
  name: 'play',
  alias: ['song', 'music', 'play2'],
  category: 'download',
  desc: 'Download song from YouTube',
  async execute({ sock, from, m, reply, args }) {
    let query = args.join(' ').trim();
    if (!query) return reply('🎵 Usage: *.play <song name>*\nExample: .play Central Cee Doja');

    await reply('🔍 Searching... *' + query + '*');

    let video = null;
    try {
      const yts = require('yt-search');
      const search = await yts(query);
      if (search.videos?.length) video = search.videos[0];
    } catch (e) { console.log('yts failed:', e.message); }

    if (!video) return reply('❌ Song not found. Try artist + song name.');

    await reply(`⬇️ Downloading: *${video.title}*\nPlease wait...`);

    const enc = encodeURIComponent(video.url);
    const dlApis = [
      `https://api.siputzx.my.id/api/d/ytmp3?url=${enc}`,
      `https://api.vreden.my.id/api/ytmp3?url=${enc}`,
      `https://apis.davidcyriltech.my.id/youtube/mp3?url=${enc}`,
      `https://apis.davidcyriltech.my.id/download/ytmp3?url=${enc}`,
      `https://api.ryzendesu.vip/api/downloader/ytmp3?url=${enc}`,
      `https://delirius-apiofc.vercel.app/download/ytmp3?url=${enc}`,
      `https://api.nekolabs.web.id/downloader/youtube/audio?url=${enc}`,
      `https://api.davidcyriltech.my.id/download/ytmp3?url=${enc}`,
    ];

    let audioBuffer = null;

    for (const api of dlApis) {
      try {
        const dl = await axios.get(api, { timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } });
        const d = dl.data;
        const audioUrl = d?.result?.download_url || d?.result?.download || d?.result?.url || d?.result?.dl_url || d?.result?.link
          || d?.data?.download_url || d?.data?.url || d?.data?.dl_url
          || d?.download_url || d?.download || d?.url || d?.dl_url || d?.link
          || (typeof d?.result === 'string' ? d.result : null)
          || (typeof d?.data === 'string' ? d.data : null);

        if (!audioUrl?.startsWith('http')) continue;

        console.log('Checking audio:', audioUrl);
        const file = await axios.get(audioUrl, {
          responseType: 'arraybuffer',
          timeout: 90000,
          maxContentLength: 25 * 1024 * 1024,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });

        const buf = Buffer.from(file.data);
        console.log('Audio size:', buf.length, 'type:', file.headers['content-type']);

        if (!isRealMp3(buf)) {
          console.log('Not real MP3, skipping API');
          continue;
        }

        audioBuffer = buf;
        break;
      } catch (e) {
        console.log('DL api failed:', api, e.message);
      }
    }

    if (!audioBuffer) return reply('❌ Download failed. All APIs gave broken audio. Try again in 1 min.');

    if (video.thumbnail) {
      await sock.sendMessage(from, { image: { url: video.thumbnail }, caption: `🎵 *${video.title}*\n\n> Powered by Da-Licco MD 👑` }, { quoted: m }).catch(()=>{});
    }

    await sock.sendMessage(from, {
      audio: audioBuffer,
      mimetype: 'audio/mpeg',
      fileName: video.title.replace(/[^\w\s]/gi, '') + '.mp3'
    }, { quoted: m });
  }
};
