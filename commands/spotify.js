const axios = require('axios');

module.exports = {
  name: 'spotify',
  alias: ['sp', 'spotifydl', 'spot'],
  async execute({ sock, from, reply, args }) {
    let url = args.join(' ').trim();
    if (url.toLowerCase().startsWith('spotify ')) url = url.slice(8).trim();
    if (!url) return reply('Send a Spotify link:\n.sp https://open.spotify.com/track/72zHuDxFQTjbL51qJQSA7j');

    if (!url.includes('spotify.com')) return reply('That is not a Spotify link ❌\nExample: .sp https://open.spotify.com/track/...');

    await reply('🎵 Downloading from Spotify...');
    try {
      const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/spotifydl?url=${encodeURIComponent(url)}`, { timeout: 90000 });
      const data = res.data;
      
      // Check all possible places for the audio link
      const audio = data?.result?.download || data?.result?.url || data?.result?.audio || data?.download || data?.url || data?.audio || data?.link;
      const title = data?.result?.title || data?.title || 'Spotify Song';
      const artist = data?.result?.artist || data?.artist || '';
      const thumb = data?.result?.thumbnail || data?.result?.image || data?.thumbnail || data?.image;

      if (!audio || typeof audio !== 'string') {
        console.log('SPOTIFY raw:', JSON.stringify(data).slice(0,800));
        return reply('Spotify download failed ❌ Try another song');
      }

      const caption = `🎵 *${title}*\n${artist ? `👤 ${artist}\n` : ''}📥 *DA-LICCO MD*`;

      // Send thumbnail + audio
      if (thumb) {
        try { await sock.sendMessage(from, { image: { url: thumb }, caption }); } catch {}
      }
      await sock.sendMessage(from, { audio: { url: audio }, mimetype: 'audio/mpeg', fileName: `${title}.mp3` }, { quoted: null });

    } catch (e) {
      console.log('SPOTIFY error:', e.message);
      await reply('Spotify is busy, try again ❌');
    }
  }
};
