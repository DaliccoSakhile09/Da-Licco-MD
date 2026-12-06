const axios = require('axios');
const yts = require('yt-search');

module.exports = { 
  name: 'song', 
  execute: async ({ sock, from, m, reply, args }) => {
    const q = args.join(' ');
    if (!q) return reply('Usage: .song Asake - Why Love');
    await reply('⏳ Downloading song...');

    try {
      let url = q;
      // If it's not a link, search for it
      if (!q.includes('youtu.be') && !q.includes('youtube.com')) {
        const search = await yts(q);
        if (!search.videos.length) return reply('Not found, try another name');
        url = search.videos[0].url;
      }

      const { data } = await axios.get(`https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(url)}`);
      
      const audioUrl = data.result?.download_url || data.result?.download || data.download || data.url;
      const title = data.result?.title || 'Song';
      
      if (!audioUrl) return reply('Not found, try .play ' + q);

      await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${title}.mp3` }, { quoted: m });
    } catch (e) {
      console.log(e);
      reply('Failed, try .play ' + q);
    }
  }
};
