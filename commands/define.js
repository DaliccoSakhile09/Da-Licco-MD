const axios = require('axios');
module.exports = { name: 'define', execute: async ({ reply, args }) => {
  const w = args[1]; if (!w) return reply('Usage: .define love');
  try { const { data } = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${w}`); await reply(`📖 *${w}*\n${data[0].meanings[0].definitions[0].definition}`); } catch { reply('Not found'); }
}}; 
