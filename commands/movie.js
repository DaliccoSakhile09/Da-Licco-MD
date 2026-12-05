const axios = require('axios');
module.exports = { name: 'movie', execute: async ({ reply, args }) => {
  const q = args.slice(1).join(' '); if (!q) return reply('Usage: .movie Avatar');
  try { const { data } = await axios.get(`https://www.omdbapi.com/?t=${encodeURIComponent(q)}&apikey=trilogy`); if (data.Response === 'False') return reply('Not found'); await reply(`🎬 *${data.Title}* (${data.Year})\n⭐ ${data.imdbRating} | ${data.Genre}\n📝 ${data.Plot}`); } catch { reply('Failed'); }
}}; 
