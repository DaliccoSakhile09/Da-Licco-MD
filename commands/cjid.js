module.exports = { name: 'cjid', execute: async ({ reply, m }) => { await reply(`Chat JID: ${m.key.remoteJid}`); }}; 
