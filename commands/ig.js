const axios = require('axios');

module.exports = {
  name: 'ig',
  alias: ['insta', 'instagram', 'igdl', 'reel'],
  async execute({ sock, from, reply, args }) {
    let url = args.join(' ').trim();
    if (url.toLowerCase().startsWith('ig ')) url = url.slice(3).trim();
    if (!url) return reply('Send an Instagram link:\n.ig https://www.instagram.com/reel/Da2AmbGhFxc/');

    if (!url.includes('instagram.com')) return reply('That is not an Instagram link ❌');

    await reply('📥 Downloading Instagram...');
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/igdl?url=${encodeURIComponent(url)}`, { timeout: 90000 });
      const data = res.data;

      let result = data?.result || data?.data || data;
      
      // If result is array (carousel)
      if (Array.isArray(result)) {
        if (!result.length) return reply('Instagram download failed ❌ Maybe private / login needed');
        for (const item of result.slice(0, 5)) {
          const mediaUrl = typeof item === 'string' ? item : item?.url || item?.download || item?.video || item?.image;
          if (!mediaUrl) continue;
          const isVideo = mediaUrl.includes('.mp4') || item?.type === 'video';
          if (isVideo) await sock.sendMessage(from, { video: { url: mediaUrl }, caption: '📥 *DA-LICCO MD*' });
          else await sock.sendMessage(from, { image: { url: mediaUrl }, caption: '📥 *DA-LICCO MD*' });
        }
        return;
      }

      const video = result?.download || result?.video || result?.url || result?.hd || result?.link;
      const image = result?.image || result?.thumbnail;
      const title = result?.title || result?.caption || 'Instagram Media';

      if (!video && !image) {
        console.log('IG raw:', JSON.stringify(data).slice(0,800));
        return reply('Instagram download failed ❌ Maybe private / login needed');
      }

      if (video) {
        await sock.sendMessage(from, { video: { url: video }, caption: `📹 *${title}*\n📥 *DA-LICCO MD*`, mimetype: 'video/mp4' });
      } else if (image) {
        await sock.sendMessage(from, { image: { url: image }, caption: `📸 *${title}*\n📥 *DA-LICCO MD*` });
      }

    } catch (e) {
      console.log('IG error:', e.message);
      await reply('Instagram is busy, try again ❌');
    }
  }
};
