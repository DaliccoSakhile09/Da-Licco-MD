const axios = require('axios');

module.exports = {
  name: 'play',
  alias: ['song', 'music', 'play2'],
  category: 'download',
  desc: 'Download song from YouTube',
  async execute({ sock, from, m, reply, args }) {
    let query = args.join(' ');
    if (query.toLowerCase().startsWith('play ')) query = query.slice(5);
    if (query.toLowerCase().startsWith('song ')) query = query.slice(5);
    if (query.toLowerCase().startsWith('music ')) query = query.slice(6);
    query = query.trim();

    if (!query) return reply('🎵 Usage: *.play <song name>*\nExample: .play Central Cee Doja');

    await reply('🔍 Searching... *' + query + '*');

    let video = null;

    // ===== SEARCH 1: yt-search =====
    try {
      const yts = require('yt-search');
      const search = await yts(query);
      if (search.videos && search.videos.length) video = search.videos[0];
    } catch (e) { console.log('yts failed:', e.message); }

    // ===== SEARCH 2: Invidious =====
    if (!video) {
      try {
        const res = await axios.get(`https://inv.nadeko.net/api/v1/search?q=${encodeURIComponent(query)}&type=video`, { timeout: 15000 });
        if (res.data && res.data.length) {
          const v = res.data[0];
          video = { url: 'https://youtube.com/watch?v=' + v.videoId, title: v.title, thumbnail: v.videoThumbnails?.[0]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg` };
        }
      } catch (e) { console.log('invidious search failed:', e.message); }
    }

    if (!video) return reply('❌ Song not found. Try again with artist + song name.');

    await reply(`⬇️ Downloading: *${video.title}*\nPlease wait...`);

    // ===== DOWNLOAD: 7 APIs - try all =====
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

    let audioUrl = null;
    for (const api of dlApis) {
      try {
        console.log('Trying DL:', api);
        const dl = await axios.get(api, { timeout: 60000, headers: { 'User-Agent': 'Mozilla/5.0' } });
        const d = dl.data;
        // Try EVERY possible field name - APIs all return different shapes
        audioUrl = d?.result?.download_url || d?.result?.download || d?.result?.url || d?.result?.dl_url || d?.result?.link
          || d?.data?.download_url || d?.data?.url || d?.data?.dl_url
          || d?.download_url || d?.download || d?.url || d?.dl_url || d?.link
          || (typeof d?.result === 'string' ? d.result : null)
          || (typeof d?.data === 'string' ? d.data : null);
        console.log('DL result:', api, !!audioUrl);
        if (audioUrl && audioUrl.startsWith('http')) break;
        else audioUrl = null;
      } catch (e) { console.log('DL api failed:', api, e.message); }
    }

    if (!audioUrl) return reply('❌ Download failed. All APIs down. Try again in 1 min.\n\nTip: Try a shorter song name.');

    if (video.thumbnail) {
      await sock.sendMessage(from, { image: { url: video.thumbnail }, caption: `🎵 *${video.title}*\n\n> Powered by Da-Licco MD 👑` }, { quoted: m }).catch(()=>{});
    }

    try {
      await sock.sendMessage(from, { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: video.title.replace(/[^\w\s]/gi, '') + '.mp3' }, { quoted: m });
    } catch (e) {
      console.log('Send audio failed, trying document:', e.message);
      await sock.sendMessage(from, { document: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: video.title.replace(/[^\w\s]/gi, '') + '.mp3' }, { quoted: m });
    }
  }
};
