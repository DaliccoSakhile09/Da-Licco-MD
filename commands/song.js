const axios = require('axios');
const yts = require('yt-search');

module.exports = {
  name: 'song',
  execute: async ({ sock, from, m, reply, args }) => {
    // YOUR index passes args = ['song', 'central', 'cee']
    // So we MUST skip the first one
    const q = args.slice(1).join(' ');
    if (!q) return reply('Usage: .song Central Cee - Doja');
    await reply('⏳ Downloading song...');

    try {
      let url = q;

      if (!q.includes('youtu.be') && !q.includes('youtube.com')) {
        const search = await yts(q);
        if (!search.videos.length) return reply('Not found, try another name');
        url = search.videos[0].url;
      }

      let data;
      try {
        const res = await axios.get(
          `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(url)}`,
          { timeout: 60000 }
        );
        data = res.data;
      } catch (firstErr) {
        console.log('First try failed, retrying API...');
        await new Promise(r => setTimeout(r, 5000));
        const res = await axios.get(
          `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(url)}`,
          { timeout: 60000 }
        );
        data = res.data;
      }

      console.log('SONG API RESPONSE:', JSON.stringify(data).slice(0, 2000));

      const r = data.result || data.data || data;
      const audioUrl =
        r?.download_url ||
        r?.download ||
        r?.url ||
        r?.link ||
        r?.audio ||
        data?.download_url ||
        data?.download ||
        data?.url ||
        (typeof r === 'string' ? r : null);

      const title = r?.title || data?.title || 'Song';

      if (!audioUrl) return reply('API gave no link. Check Render logs for SONG API RESPONSE');

      await sock.sendMessage(
        from,
        { audio: { url: audioUrl }, mimetype: 'audio/mpeg', fileName: `${title}.mp3` },
        { quoted: m }
      );
    } catch (e) {
      console.log('SONG ERROR:', e.response?.data || e.message);
      reply('Failed, try .play ' + q);
    }
  }
};
