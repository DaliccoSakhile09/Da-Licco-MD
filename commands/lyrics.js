const axios = require('axios');
module.exports = { name: 'lyrics', execute: async ({ reply, args }) => {
  const q = args.slice(1).join(' '); if (!q) return reply('Usage: .lyrics Asake - Why Love');
  try { const [artist, title] = q.split('-').map(s=>s.trim()); const { data } = await axios.get(`https://api.lyrics.ovh/v1/${artist}/${title}`); await reply(`🎵 *${q}*\n\n${data.lyrics.slice(0,3000)}`); } catch { reply('Lyrics not found, try Artist - Title'); }
}}; 
