const axios = require('axios');

module.exports = {
  name: 'tiktok',
  alias: ['tt', 'ttdl', 'tiktokdl'],
  async execute({ sock, from, reply, args }) {
    let url = args.join(' ').trim();
    if (url.toLowerCase().startsWith('tiktok ')) url = url.slice(7).trim();
    if (url.toLowerCase().startsWith('tt ')) url = url.slice(3).trim();
    if (!url) return reply('Send a TikTok link:\n.tt https://vt.tiktok.com/ZSVmEU4E7/');

    if (!url.includes('tiktok.com')) return reply('That is not a TikTok link ❌');

    await reply('📥 Downloading TikTok...');
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/ttdl?url=${encodeURIComponent(url)}`, { timeout: 90000 });
      const data = res.data;

      const result = data?.result || data?.data || data;
      
      const video = result?.download || result?.video || result?.url || result?.no_watermark || result?.nowm || result?.play || data?.download || data?.video || data?.url;
      const music = result?.music || result?.audio;
      const title = result?.title || result?.caption || data?.title || 'TikTok Video';
      const author = result?.author || result?.username || data?.author || '';
      const thumb = result?.thumbnail || result?.cover || result?.image;

      if (!video || typeof video !== 'string') {
        console.log('TT raw:', JSON.stringify(data).slice(0,800));
        return reply('TikTok download failed ❌ Try another link');
      }

      const caption = `🎵 *${title}*\n${author ? `👤 ${author}\n` : ''}📥 *DA-LICCO MD*`;

      await sock.sendMessage(from, { video: { url: video }, caption, mimetype: 'video/mp4' });

    } catch (e) {
      console.log('TT error:', e.message);
      await reply('TikTok is busy, try again ❌');
    }
  }
};
