const axios = require('axios');

module.exports = {
  name: 'fb',
  alias: ['facebook', 'fbdl', 'fbvideo'],
  async execute({ sock, from, reply, args }) {
    let url = args.join(' ').trim();
    if (url.toLowerCase().startsWith('fb ')) url = url.slice(3).trim();
    if (!url) return reply('Send a Facebook link:\n.fb https://www.facebook.com/share/v/14o9bU8EiqT/');

    if (!url.includes('facebook.com') && !url.includes('fb.watch')) return reply('That is not a Facebook link ❌');

    await reply('📥 Downloading Facebook video...');
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/fbdl?url=${encodeURIComponent(url)}`, { timeout: 90000 });
      const data = res.data;

      // Check all possible places for video link
      const video = data?.result?.download || data?.result?.video || data?.result?.url || data?.result?.hd || data?.result?.sd || data?.download || data?.video || data?.url || data?.link;
      const title = data?.result?.title || data?.title || 'Facebook Video';
      const thumb = data?.result?.thumbnail || data?.result?.image || data?.thumbnail;

      if (!video || typeof video !== 'string') {
        console.log('FB raw:', JSON.stringify(data).slice(0,800));
        return reply('Facebook download failed ❌ Maybe the video is private');
      }

      const caption = `📹 *${title}*\n📥 *DA-LICCO MD*`;

      await sock.sendMessage(from, { video: { url: video }, caption, mimetype: 'video/mp4' });

    } catch (e) {
      console.log('FB error:', e.message);
      await reply('Facebook is busy, try again ❌');
    }
  }
};
