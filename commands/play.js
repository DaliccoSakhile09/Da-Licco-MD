const axios = require('axios');

module.exports = {
  name: 'play',
  alias: ['song', 'music'],
  category: 'download',
  desc: 'Download song from YouTube',
  async execute({ sock, from, m, reply, args }) {
    const query = args.slice(1).join(' ');
    if (!query) return reply('🎵 Usage: *.play <song name>*\nExample: .play Asake Lonely At The Top');

    await reply('🔍 Searching... *' + query + '*');

    try {
      // 1. SEARCH - use YouTube search via invidious (no key)
      let videoUrl = '', title = query, thumbnail = '';
      try {
        const search = await axios.get(`https://api.davidcyriltech.my.id/search/yt?q=${encodeURIComponent(query)}`, { timeout: 20000 });
        const r = search.data?.result?.[0] || search.data?.results?.[0] || search.data?.[0];
        if (r?.url) { videoUrl = r.url; title = r.title || query; thumbnail = r.thumbnail || r.image || ''; }
      } catch(e){ console.log('Search API 1 failed:', e.message); }

      // Fallback search: if first failed, try direct YouTube link search via yt.lemnoslife
      if (!videoUrl) {
        try {
          const s2 = await axios.get(`https://yt.lemnoslife.com/api/v1/search?q=${encodeURIComponent(query)}`, { timeout: 20000 });
          const v = s2.data?.[0];
          if (v?.videoId) { videoUrl = `https://youtube.com/watch?v=${v.videoId}`; title = v.title || query; thumbnail = v.videoThumbnails?.[0]?.url || ''; }
        } catch(e){ console.log('Search API 2 failed:', e.message); }
      }

      if (!videoUrl) return reply('❌ Song not found. Try again with artist + song name.');

      await reply(`⬇️ Downloading: *${title}*\nPlease wait...`);

      // 2. DOWNLOAD - try 3 APIs in order
      let audioUrl = '';

      // Try 1 - DavidCyril
      try {
        const dl = await axios.get(`https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(videoUrl)}`, { timeout: 30000 });
        audioUrl = dl.data?.result?.download_url || dl.data?.result?.url || dl.data?.download_url || '';
        console.log('DL Try 1:', audioUrl ? 'OK' : JSON.stringify(dl.data).slice(0,200));
      } catch(e){ console.log('DL Try 1 failed:', e.message); }

      // Try 2 - SaveTube / Cobalt style API
      if (!audioUrl) {
        try {
          const dl2 = await axios.get(`https://api.savetube.me/download?url=${encodeURIComponent(videoUrl)}`, { timeout: 30000 });
          audioUrl = dl2.data?.result?.download_url || dl2.data?.url || '';
          console.log('DL Try 2:', audioUrl ? 'OK' : 'empty');
        } catch(e){ console.log('DL Try 2 failed:', e.message); }
      }

      // Try 3 - ytmp3 via api
      if (!audioUrl) {
        try {
          const dl3 = await axios.get(`https://api.ytmp3.mobi/api/download?url=${encodeURIComponent(videoUrl)}&format=mp3`, { timeout: 30000 });
          audioUrl = dl3.data?.download_url || dl3.data?.url || '';
        } catch(e){ console.log('DL Try 3 failed:', e.message); }
      }

      if (!audioUrl) return reply('❌ All download servers are down right now.\nTry again in 5 mins, or try another song.\n\nCheck Render logs to see which API failed.');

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
