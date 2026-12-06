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

      // Adeel API sleeps on Render, so we retry once
      let data;
      try {
        const res = await axios.get(
          `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(url)}`,
          { timeout: 60000 }
        );
        data = res.data;
      } catch (firstErr) {
        console.log('First try failed, retrying API (Render waking up)...');
        await new Promise(r => setTimeout(r, 5000));
        const res = await axios.get(
          `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(url)}`,
          { timeout: 60000 }
        );
        data = res.data;
      }

      // DEBUG - check Render logs for this line
      console.log('SONG API RESPONSE:', JSON.stringify(data).slice(0, 2000));

      // Handle every possible API shape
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
