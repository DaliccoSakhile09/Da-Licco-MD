const axios = require('axios');

module.exports = {
  name: 'play',
  alias: ['song', 'music'],
  category: 'download',
  desc: 'Download song from YouTube',
  async execute({ sock, from, m, reply, args }) {
    let query = args.join(' ');
    // args from index.js includes command name, strip it
    if (query.toLowerCase().startsWith('play ')) query = query.slice(5);
    if (query.toLowerCase().startsWith('song ')) query = query.slice(5);
    if (query.toLowerCase().startsWith('music ')) query = query.slice(6);
    query = query.trim();

    if (!query) return reply('🎵 Usage: *.play <song name>*\nExample: .play Central Cee Doja');

    await reply('🔍 Searching... *' + query + '*');

    let video = null;

    // ===== SEARCH 1: yt-search (try first) =====
    try {
      const yts = require('yt-search');
      const search = await yts(query);
      if (search.videos && search.videos.length) video = search.videos[0];
    } catch (e) { console.log('yts failed:', e.message); }

    // ===== SEARCH 2: Invidious API (backup when yts blocked) =====
    if (!video) {
      try {
        const res = await axios.get(`https://inv.nadeko.net/api/v1/search?q=${encodeURIComponent(query)}&type=video`, { timeout: 15000 });
        if (res.data && res.data.length) {
          const v = res.data[0];
          video = {
            url: 'https://youtube.com/watch?v=' + v.videoId,
            title: v.title,
            thumbnail: v.videoThumbnails?.[0]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`
          };
        }
      } catch (e) { console.log('invidious search failed:', e.message); }
    }

    // ===== SEARCH 3: David Cyril Search API (last backup) =====
    if (!video) {
      try {
        const res = await axios.get(`https://apis.davidcyriltech.my.id/search/youtube?query=${encodeURIComponent(query)}`, { timeout: 15000 });
        const list = res.data?.result || res.data?.results || [];
        if (list.length) {
          const v = list[0];
          video = {
            url: v.url,
            title: v.title,
            thumbnail: v.thumbnail
          };
        }
      } catch (e) { console.log('david search failed:', e.message); }
    }

    if (!video) return reply('❌ Song not found. Try again with artist + song name.');

    await reply(`⬇️ Downloading: *${video.title}*\nPlease wait...`);

    // ===== DOWNLOAD: try 3 APIs =====
    const dlApis = [
      `https://apis.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(video.url)}`,
      `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(video.url)}`,
      `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(video.url)}`
    ];

    let audioUrl = null;
    for (const api of dlApis) {
      try {
        const dl = await axios.get(api, { timeout: 60000 });
        audioUrl = dl.data?.result?.download_url || dl.data?.result?.download || dl.data?.result?.url || dl.data?.download_url || dl.data?.download || dl.data?.url;
        if (audioUrl) break;
      } catch (e) { console.log('DL api failed:', api, e.message); }
    }

    if (!audioUrl) return reply('❌ Download failed. All APIs down. Try again in 1 min.');

    if (video.thumbnail) {
      await sock.sendMessage(from, { image: { url: video.thumbnail }, caption: `🎵 *${video.title}*\n\n> Powered by Da-Licco MD 👑` }, { quoted: m }).catch(()=>{});
    }

    await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: video.title.replace(/[^\w\s]/gi, '') + '.mp3' }, { quoted: m });
  }
};
