module.exports = { name: 'id', execute: async ({ reply, m }) => { await reply(`Chat JID: ${m.key.remoteJid}`); }};
