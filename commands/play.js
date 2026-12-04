const axios = require('axios');
const yts = require('yt-search');

module.exports = {
  name: 'play',
  alias: ['song'],
  async execute({ sock, from, m, reply, args }) {
    const query = args.slice(1).join(' ');
    if (!query) return reply('Give me a song name: .play amapiano');

    try {
      await reply('🔍 Searching...');

      // 1. Search YouTube
      const search = await yts(query);
      const video = search.videos[0];
      if (!video) return reply('Song not found ❌');

      await reply(`🎵 Downloading: *${video.title}*\n⏱️ ${video.timestamp} | 👁️ ${video.views}`);

      // 2. Download MP3 via free API
      const res = await axios.get('https://api.davidcyriltech.com/download/ytmp3?url=' + encodeURIComponent(video.url));
      const dl = res.data?.download_url || res.data?.result?.download_url || res.data?.url;

      if (!dl) return reply('Download failed, try another song ❌');

      // 3. Send as audio
      await sock.sendMessage(from, {
        audio: { url: dl },
        mimetype: 'audio/mpeg',
        fileName: video.title + '.mp3'
      }, { quoted: m });

    } catch (e) {
      await reply('Play failed ❌\n' + e.message);
    }
  }
};
