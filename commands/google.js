const axios = require('axios');
module.exports = { name: 'google', execute: async ({ reply, args }) => {
  const q = args.slice(1).join(' '); if (!q) return reply('Usage: .google Who is Sakhile');
  try { const { data } = await axios.get(`https://api.davidcyriltech.my.id/search/google?q=${encodeURIComponent(q)}`); const r = data.result?.[0]; await reply(r ? `🔍 *${r.title}*\n${r.snippet}\n${r.link}` : 'No results'); } catch { reply('Search failed, try .search '+q); }
}}; 
