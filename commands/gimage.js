const axios = require('axios');

module.exports = {
  name: 'gimage',
  alias: ['googlephoto', 'googleimage', 'gphoto', 'gimg'],
  async execute({ sock, from, reply, args }) {
    let q = args.join(' ');
    if (q.toLowerCase().startsWith('gimage ')) q = q.slice(7);
    if (q.toLowerCase().startsWith('googlephoto ')) q = q.slice(12);
    q = q.trim();
    if (!q) return reply('Send a search: .gimage mehndi design');

    await reply('🔍 Searching Google photo...');
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/gimage?q=${encodeURIComponent(q)}`, { timeout: 60000 });
      
      const data = res.data;
      // API can return images in different places - check all
      let images = data?.result || data?.images || data?.data || data?.photos || data;
      
      // If result is object with url inside
      if (!Array.isArray(images)) {
        if (typeof images === 'string') images = [images];
        else if (images?.url) images = [images.url];
        else if (images?.image) images = [images.image];
        else {
          console.log('GIMAGE raw:', JSON.stringify(data).slice(0,800));
          return reply('No photo found for that ❌ Try another word');
        }
      }

      // Clean to just URLs
      images = images.map(x => typeof x === 'string' ? x : x?.url || x?.image || x?.link).filter(Boolean);
      
      if (!images.length) return reply('No photo found for that ❌ Try another word');

      // Send first 3 photos
      const toSend = images.slice(0, 3);
      for (const url of toSend) {
        try {
          await sock.sendMessage(from, { image: { url }, caption: `📸 *${q}*` });
        } catch {
          await reply(url);
        }
      }
    } catch (e) {
      console.log('GIMAGE error:', e.message);
      await reply('Google photo is busy, try again ❌');
    }
  }
};
