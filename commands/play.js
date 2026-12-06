const axios = require('axios');
const yts = require('yt-search');

module.exports = {
  name: 'play',
  alias: ['song', 'music'],
  category: 'download',
  desc: 'Download song from YouTube',
  async execute({ sock, from, m, reply, args }) {
    // args sometimes includes command name, sometimes not - handle both
    let query = args.join(' ');
    if (query.toLowerCase().startsWith('play ')) query = query.slice(5);
    if (query.toLowerCase().startsWith('song ')) query = query.slice(5);
    query = query.trim();
    
    if (!query) return reply('🎵 Usage: *.play <song name>*\nExample: .play Asake Lonely At The Top');

    await reply('🔍 Searching... *' + query + '*');

    try {
      // 1. SEARCH - use yt-search (no API needed, never dies)
      const search = await yts(query);
      if (!search.videos.length) return reply('❌ Song not found. Try again with artist + song name.');
      
      const video = search.videos[0];
      const videoUrl = video.url;
      const title = video.title;
      const thumbnail = video.thumbnail;

      await reply(`⬇️ Downloading: *${title}*\nPlease wait...`);

      // 2. DOWNLOAD - YOUR API ONLY
      const dl = await axios.get(`https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(videoUrl)}`, { timeout: 60000 });
      
      const audioUrl = dl.data?.result?.download_url || dl.data?.result?.download || dl.data?.download_url || dl.data?.download || dl.data?.url;

      if (!audioUrl) {
        console.log('Play DL data:', JSON.stringify(dl.data).slice(0,500));
        return reply('❌ Download failed. API returned no link. Try another song.');
      }

      if (thumbnail) {
        await sock.sendMessage(from, { image: { url: thumbnail }, caption: `🎵 *${title}*\n\n> Powered by Da-Licco MD 👑` }, { quoted: m }).catch(()=>{});
      }

      await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: title + '.mp3' }, { quoted: m });

    } catch (e) {
      console.log('Play error:', e.message);
      await reply('❌ Play failed: ' + e.message);
    }
  }
};
