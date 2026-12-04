const axios = require('axios');
const ytSearch = require('yt-search');

module.exports = {
  name: 'play',
  alias: ['song', 'mp3'],
  async execute({ sock, from, m, reply, args }) {
    const query = args.join(' ');
    if (!query) return reply('Usage: .play <song name>\nExample: .play central cee midnight drip');

    try {
      await reply('🔎 Searching...');
      const search = await ytSearch(query);
      const video = search.videos[0];
      if (!video) return reply('❌ Not found');

      await reply(`🎵 Downloading: ${video.title}\n⏱️ ${video.timestamp} | 👁️ ${video.views}`);

      const url = video.url;
      let audioUrl = null;

      // Try API 1
      try {
        const r1 = await axios.get(`https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(url)}`, { timeout: 20000 });
        audioUrl = r1.data?.result?.download?.url || r1.data?.result?.url || r1.data?.download;
      } catch {}

      // Try API 2 if first failed
      if (!audioUrl) {
        try {
          const r2 = await axios.get(`https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(url)}`, { timeout: 20000 });
          audioUrl = r2.data?.data?.dl || r2.data?.data?.download || r2.data?.dl;
        } catch {}
      }

      if (!audioUrl) return reply('❌ Download API failed, try again in 1 min');

      await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${video.title}.mp3` }, { quoted: m });

    } catch (e) {
      await reply('Play failed ❌\n' + e.message);
    }
  }
};
