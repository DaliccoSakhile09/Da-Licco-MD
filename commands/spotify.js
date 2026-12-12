const axios = require('axios');

module.exports = {
  name: 'ig',
  alias: ['insta', 'instagram', 'igdl', 'reel'],
  async execute({ sock, from, reply, args, m }) {
    let url = args.join(' ').trim();
    if (url.toLowerCase().startsWith('ig ')) url = url.slice(3).trim();
    if (!url) return reply('Send an Instagram link:\n.ig https://www.instagram.com/reel/Da2AmbGhFxc/');
    if (!url.includes('instagram.com') && !url.includes('instagr.am')) return reply('That is not an Instagram link ❌');

    await reply('📥 Downloading Instagram... G4S...');

    const findMedia = (data) => {
      if (!data) return null;
      if (typeof data === 'string' && data.startsWith('http')) return data;
      return data?.result?.download || data?.result?.video || data?.result?.url || data?.result?.hd || data?.result?.link || data?.result?.image ||
             data?.download || data?.video || data?.url || data?.link || data?.image ||
             data?.data?.video || data?.data?.url || data?.data?.download || data?.data?.image || null;
    };

    // 3 APIs - try in order
    const apis = [
      `https://api.giftedtech.co.ke/api/download/igdl?apikey=gifted&url=${encodeURIComponent(url)}`,
      `https://adeel-xtech-api.onrender.com/api/igdl?url=${encodeURIComponent(url)}`,
      `https://freeapi.pro/api/alldl?url=${encodeURIComponent(url)}`
    ];

    let mediaUrl = null;
    let rawData = null;
    let isCarousel = false;

    for (let i = 0; i < apis.length; i++) {
      try {
        console.log(`IG trying API ${i+1}`);
        const res = await axios.get(apis[i], { timeout: 60000 });
        rawData = res.data;
        let result = rawData?.result || rawData?.data || rawData;

        // Carousel - array of items
        if (Array.isArray(result) && result.length) {
          isCarousel = true;
          mediaUrl = result; // keep array
          console.log(`✅ IG API ${i+1} worked - carousel ${result.length} items`);
          break;
        }
        // Also check if result itself is array inside data
        if (Array.isArray(rawData?.data) && rawData.data.length) {
          isCarousel = true;
          mediaUrl = rawData.data;
          break;
        }

        mediaUrl = findMedia(rawData);
        if (mediaUrl) { console.log(`✅ IG API ${i+1} worked`); break; }
        console.log(`❌ IG API ${i+1} no media`);
      } catch (e) {
        console.log(`❌ IG API ${i+1} failed:`, e.message);
      }
    }

    if (!mediaUrl) {
      return reply('Instagram download failed ❌\nMaybe private / login needed.\nTry a PUBLIC reel.');
    }

    const sendOne = async (link, idx = 0) => {
      try {
        const isVideo = link.includes('.mp4') || link.includes('video');
        const res = await axios.get(link, { responseType: 'arraybuffer', timeout: 120000, headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.instagram.com/' } });
        const buffer = Buffer.from(res.data);
        if (buffer.length < 5000) throw new Error('too small');
        if (isVideo) {
          await sock.sendMessage(from, { video: buffer, caption: idx === 0 ? `📹 *Instagram | G4S*\n\n📥 *DA-LICCO MD* 👑` : undefined, mimetype: 'video/mp4' }, { quoted: m });
        } else {
          await sock.sendMessage(from, { image: buffer, caption: idx === 0 ? `📸 *Instagram | G4S*\n\n📥 *DA-LICCO MD* 👑` : undefined }, { quoted: m });
        }
      } catch (e) {
        console.log('IG send buffer failed, trying URL:', e.message);
        // Fallback to URL
        const isVideo = link.includes('.mp4');
        if (isVideo) await sock.sendMessage(from, { video: { url: link }, caption: '📥 *DA-LICCO MD | G4S*', mimetype: 'video/mp4' }, { quoted: m });
        else await sock.sendMessage(from, { image: { url: link }, caption: '📥 *DA-LICCO MD | G4S*' }, { quoted: m });
      }
    };

    try {
      if (isCarousel && Array.isArray(mediaUrl)) {
        // Send up to 5 carousel items
        for (let i = 0; i < Math.min(mediaUrl.length, 5); i++) {
          const item = mediaUrl[i];
          const link = typeof item === 'string' ? item : item?.url || item?.download || item?.video || item?.image;
          if (!link) continue;
          await sendOne(link, i);
        }
        return;
      }

      await sendOne(mediaUrl, 0);

    } catch (e) {
      console.log('IG send error:', e.message);
      await reply('Instagram found but failed to send ❌ Try a shorter reel.');
    }
  }
};
