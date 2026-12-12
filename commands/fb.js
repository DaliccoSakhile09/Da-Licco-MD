const axios = require('axios');

module.exports = {
  name: 'fb',
  alias: ['facebook', 'fbdl', 'fbvideo'],
  async execute({ sock, from, reply, args, m }) {
    let url = args.join(' ').trim();
    if (url.toLowerCase().startsWith('fb ')) url = url.slice(3).trim();
    if (!url) return reply('Send a Facebook link:\n.fb https://www.facebook.com/share/v/14o9bU8EiqT/');
    if (!url.includes('facebook.com') && !url.includes('fb.watch') && !url.includes('fb.com')) return reply('That is not a Facebook link ❌');

    await reply('📥 Downloading Facebook video... G4S...');

    const findVideo = (data) => {
      if (!data) return null;
      if (typeof data === 'string' && data.startsWith('http')) return data;
      // Try every possible shape
      return data?.result?.download || data?.result?.video || data?.result?.hd || data?.result?.sd || data?.result?.url || data?.result?.link ||
             data?.download || data?.video || data?.url || data?.link || data?.data?.video || data?.data?.url ||
             data?.result?.[0]?.url || data?.data?.[0]?.url || null;
    };
    const findTitle = (data) => data?.result?.title || data?.title || data?.data?.title || 'Facebook Video';

    // 3 APIs - try in order
    const apis = [
      // 1. Gifted - free, no key needed for test
      `https://api.giftedtech.co.ke/api/download/fbdl?apikey=gifted&url=${encodeURIComponent(url)}`,
      // 2. Your old Adeel - keep it as backup
      `https://adeel-xtech-api.onrender.com/api/fbdl?url=${encodeURIComponent(url)}`,
      // 3. FreeAPI AllDL - free, no key
      `https://freeapi.pro/api/alldl?url=${encodeURIComponent(url)}`
    ];

    let videoUrl = null;
    let title = 'Facebook Video';

    for (let i = 0; i < apis.length; i++) {
      try {
        console.log(`FB trying API ${i+1}:`, apis[i].slice(0,60));
        const res = await axios.get(apis[i], { timeout: 60000 });
        videoUrl = findVideo(res.data);
        if (videoUrl) { title = findTitle(res.data); console.log(`✅ FB API ${i+1} worked`); break; }
        console.log(`❌ FB API ${i+1} no video, trying next`);
      } catch (e) {
        console.log(`❌ FB API ${i+1} failed:`, e.message);
      }
    }

    if (!videoUrl || typeof videoUrl !== 'string') {
      return reply('Facebook download failed ❌\nMaybe the video is private / friends-only.\nTry a public video / reel.');
    }

    try {
      // Download video as buffer first - WhatsApp hates some CDN links directly
      const vidRes = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 120000, headers: { 'User-Agent': 'Mozilla/5.0' } });
      const buffer = Buffer.from(vidRes.data);
      if (buffer.length < 10000) throw new Error('Video too small');

      await sock.sendMessage(from, {
        video: buffer,
        caption: `📹 *${title}*\n\n📥 *DA-LICCO MD | G4S* 👑`,
        mimetype: 'video/mp4'
      }, { quoted: m });

    } catch (e) {
      console.log('FB send as buffer failed, trying as URL:', e.message);
      // Last fallback - send as URL
      try {
        await sock.sendMessage(from, { video: { url: videoUrl }, caption: `📹 *${title}*\n\n📥 *DA-LICCO MD | G4S* 👑`, mimetype: 'video/mp4' }, { quoted: m });
      } catch (e2) {
        await reply('Facebook video found but too big to send ❌ Try a shorter video.');
      }
    }
  }
};
