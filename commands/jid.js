module.exports = { name: 'jid', execute: async ({ reply, m }) => { await reply(`Your JID: ${m.key.remoteJid}\nYour ID: ${m.key.participant || m.key.remoteJid}`); }}; 
