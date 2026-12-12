const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const path = require('path');
const qrcode = require('qrcode-terminal');
const axios = require('axios');

// ✅ YOUR REAL OWNER NUMBER - FIXED
const OWNER_JID = '27786436908@s.whatsapp.net';
const OWNER = '27786436908';
const PREFIX = '.';
const BOT_NAME = 'DA-LICCO MD';

// --- LOAD COMMANDS FOLDER IF EXISTS ---
const commands = new Map();
const cmdPath = path.join(__dirname, 'commands');
if (fs.existsSync(cmdPath)) {
  for (const file of fs.readdirSync(cmdPath)) {
    if (!file.endsWith('.js')) continue;
    try {
      const cmd = require(path.join(cmdPath, file));
      if (!cmd.name) continue;
      commands.set(cmd.name, cmd);
      if (cmd.alias) for (const a of cmd.alias) commands.set(a, cmd);
      console.log(`Loaded plugin: ${cmd.name}`);
    } catch (e) { console.log(`Failed plugin ${file}:`, e.message); }
  }
}

let chatbotOn = true;
let chatHistory = {};

// ===== ANTIDELETE + ANTILINK + ANTIGCBAN - INDEX ONLY =====
const deletedCache = new Map();
const linkWarns = new Map();

// ===== SETTINGS - NEVER RESET ON DISCONNECT / REPAIR =====
const DEFAULT_SETTINGS = { antidelete: false, antilink: false, antilinkAction: 'warn', antigcban: false, antistatus: false, antistatusAction: 'warn' };
function loadSettings() {
  try {
    const file = JSON.parse(fs.readFileSync('./settings.json', 'utf8'));
    // Merge: file wins, defaults only fill missing keys - never overwrite ON with OFF
    return { ...DEFAULT_SETTINGS, ...file };
  } catch {
    // No file yet - create it with defaults once, never again
    try { fs.writeFileSync('./settings.json', JSON.stringify(DEFAULT_SETTINGS, null, 2)); } catch {}
    return { ...DEFAULT_SETTINGS };
  }
}
let settings = loadSettings();
function saveSettings() { try { fs.writeFileSync('./settings.json', JSON.stringify(settings, null, 2)); } catch {} }

async function start() {
  // ✅ RELOAD settings from file on EVERY start / reconnect / repair - keeps your ON/OFF
  settings = loadSettings();
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: [BOT_NAME, 'Chrome', '1.0'] });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true });
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      // ✅ Do NOT reset settings here - loadSettings() in start() will keep them
      if (shouldReconnect) start();
    }
    if (connection === 'open') console.log(`✅ ${BOT_NAME} ONLINE - Richards Bay 👑 Owner: ${OWNER} | antistatus:${settings.antistatus} antilink:${settings.antilink} antidelete:${settings.antidelete} antigcban:${settings.antigcban}`);
  });

  // ===== ANTIGCBAN - GROUP CLOSE PROTECTION - INDEX ONLY =====
  sock.ev.on('groups.update', async (updates) => {
    for (const update of updates) {
      try {
        if (update.announce !== true) continue;
        const author = update.author || '';
        const authorNum = String(author).split('@')[0].replace(/[^0-9]/g, '');
        if (authorNum === '27786436908' || authorNum.endsWith('786436908')) continue;
        if (author === sock.user.id) continue;
        if (!settings.antigcban) continue;
        let botIsAdmin = false;
        try { const meta = await sock.groupMetadata(update.id); const bp = meta.participants.find(p => p.id === sock.user.id); botIsAdmin = bp?.admin === 'admin' || bp?.admin === 'superadmin'; } catch {}
        if (!botIsAdmin) continue;
        await sock.groupSettingUpdate(update.id, 'not_announcement');
        await sock.sendMessage(update.id, { text: `🛡️ *ANTIGCBAN*\n\n@${author.split('@')[0]} tried to close this group. I reopened it.\n\n📍 Richards Bay x G4S`, mentions: [author] });
      } catch {}
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const from = m.key.remoteJid;
    const isGroup = from.endsWith('@g.us');
    const sender = m.key.participant || from;
    const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || '';
    const reply = async (text) => { await sock.sendMessage(from, { text }, { quoted: m }); };

    const senderNum = String(sender).split('@')[0].replace(/[^0-9]/g, '');
    const senderAlt = String(m.key.participantAlt || '').split('@')[0].replace(/[^0-9]/g, '');
    const isOwner = sender === OWNER_JID || senderNum === OWNER || senderAlt === OWNER || senderNum.endsWith(OWNER.slice(-9)) || senderAlt.endsWith(OWNER.slice(-9));

    // ===== ANTIDELETE CATCHER - MUST BE BEFORE if(!body) =====
    if (m.message?.protocolMessage?.type === 0 && settings.antidelete) {
      const deletedKey = m.message.protocolMessage.key;
      const original = deletedCache.get(deletedKey.id);
      if (original) {
        const deleter = m.key.participant || m.key.remoteJid;
        const origText = original.message?.conversation || original.message?.extendedTextMessage?.text || original.message?.imageMessage?.caption || original.message?.videoMessage?.caption || '(media / no text)';
        await sock.sendMessage(from, {
          text: `🛡️ *ANTIDELETE | G4S*\n\n👀 @${deleter.split('@')[0]} deleted:\n\n${origText}\n\n📍 Richards Bay x G4S 👑`,
          mentions: [deleter]
        }).catch(()=>{});
        if (original.message?.imageMessage) {
          try {
            const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
            const stream = await downloadContentFromMessage(original.message.imageMessage, 'image');
            let buf = Buffer.from([]);
            for await (const c of stream) buf = Buffer.concat([buf, c]);
            await sock.sendMessage(from, { image: buf, caption: '🛡️ Deleted image recovered' }).catch(()=>{});
          } catch {}
        }
      }
      return;
    }
    if (m.key.id) {
      deletedCache.set(m.key.id, m);
      if (deletedCache.size > 1000) deletedCache.delete(deletedCache.keys().next().value);
    }

    if (!body) return;

    // ===== ANTIGCBAN - WEIRD MESSAGES + BOT USERS - INDEX ONLY =====
    if (settings.antigcban && isGroup && !isOwner && !body.startsWith(PREFIX)) {
      let senderIsAdmin = false;
      let botIsAdmin = false;
      try {
        const meta = await sock.groupMetadata(from);
        const sp = meta.participants.find(p => p.id === sender || p.id.split('@')[0] === sender.split('@')[0]);
        senderIsAdmin = sp?.admin === 'admin' || sp?.admin === 'superadmin';
        const bp = meta.participants.find(p => p.id === sock.user.id);
        botIsAdmin = bp?.admin === 'admin' || bp?.admin === 'superadmin';
      } catch {}
      if (!senderIsAdmin && botIsAdmin) {
        if (m.key.id?.startsWith('BAE5')) {
          await sock.sendMessage(from, { text: `🤖 @${sender.split('@')[0]} is a BOT user - REMOVED!\n\nNo bots allowed unless admin.\n\n📍 Richards Bay x G4S`, mentions: [sender] }).catch(()=>{});
          await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(()=>{});
          return;
        }
        const mentions = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.length || 0;
        const captionLen = (m.message.imageMessage?.caption || m.message.videoMessage?.caption || '').length;
        const msgSize = JSON.stringify(m).length;
        const hasWeirdChars = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]{10,}/.test(body);
        const emojiCount = (body.match(/[\u{1F000}-\u{1FAFF}]/gu) || []).length;
        let reason = null;
        if (body.length > 50000) reason = 'Too long text (crash attempt)';
        else if (captionLen > 20000) reason = 'Too long caption';
        else if (mentions > 50) reason = `Mass mention (${mentions} people)`;
        else if (msgSize > 200000) reason = 'Oversized message (crash attempt)';
        else if (hasWeirdChars) reason = 'Invisible crash characters';
        else if (emojiCount > 50) reason = 'Emoji spam / crash';
        if (reason) {
          await sock.sendMessage(from, { delete: m.key }).catch(()=>{});
          await sock.sendMessage(from, { text: `🛡️ *ANTIGCBAN*\n\n@${sender.split('@')[0]} REMOVED!\nReason: ${reason}\n\nWeird messages WhatsApp can't read are not allowed.`, mentions: [sender] }).catch(()=>{});
          await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(()=>{});
          return;
        }
      }
    }

    // ===== ANTISTATUS - 2 WIRE LINES ONLY - ALL LOGIC IN commands/antistatus.js =====
    const antistatusCmd = commands.get('antistatus');
    if (antistatusCmd?.check) { const handled = await antistatusCmd.check({ sock, from, m, sender, isGroup, isOwner, body, reply, PREFIX }); if (handled) return; }

    // ===== ANTILINK - INDEX ONLY, ONLY IF BOT IS ADMIN =====
    if (settings.antilink && isGroup && !isOwner && !body.startsWith(PREFIX)) {
      const linkRegex = /https?:\/\/|www\.|wa\.me\/|t\.me\/|chat\.whatsapp\.com\/|instagram\.com\/|tiktok\.com\/|facebook\.com\/|youtube\.com\/|youtu\.be\//i;
      if (linkRegex.test(body)) {
        let botIsAdmin = false;
        try {
          const meta = await sock.groupMetadata(from);
          const botJid = sock.user.id;
          const botPart = meta.participants.find(p => p.id === botJid || p.id.split(':')[0] === botJid.split(':')[0] || p.id.split('@')[0] === botJid.split('@')[0]);
          botIsAdmin = botPart?.admin === 'admin' || botPart?.admin === 'superadmin';
        } catch {}
        if (!botIsAdmin) {
          await reply('⚠️ Antilink is ON but I am NOT admin, so I cannot delete links. Make me admin bro 👑');
          return;
        }
        await sock.sendMessage(from, { delete: m.key }).catch(()=>{});
        const warnKey = `${from}-${sender}`;
        const warns = (linkWarns.get(warnKey) || 0) + 1;
        linkWarns.set(warnKey, warns);
        if (settings.antilinkAction === 'kick' || warns >= 2) {
          linkWarns.delete(warnKey);
          await sock.sendMessage(from, { text: `🚨 @${sender.split('@')[0]} sent link ${warns}x - KICKED! 🔗\n\nNo links in this group.`, mentions: [sender] }).catch(()=>{});
          await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(()=>{});
        } else {
          await sock.sendMessage(from, { text: `⚠️ *ANTILINK WARNING 1/2* ⚠️\n\n@${sender.split('@')[0]} Don't send links here!\nNext link = KICK 🔗\n\n📍 Richards Bay x G4S`, mentions: [sender] }).catch(()=>{});
        }
        return;
      }
    }

    if (body.startsWith(PREFIX)) {
      const parts = body.slice(1).trim().split(' ');
      const cmd = parts[0].toLowerCase();
      const args = parts;

      if (cmd === 'antidelete' || cmd === 'antidel' || cmd === 'adel') {
        if (!isOwner) return reply('❌ Owner only 👑');
        if (args[1] === 'on') { settings.antidelete = true; saveSettings(); await reply('✅ Antidelete ON 🛡️\nI will catch deleted messages now.'); }
        else if (args[1] === 'off') { settings.antidelete = false; saveSettings(); await reply('❌ Antidelete OFF'); }
        else await reply(`🛡️ Antidelete: ${settings.antidelete ? 'ON ✅' : 'OFF ❌'}\n.antidelete on / off`);
        return;
      }
      if (cmd === 'antilink' || cmd === 'antilinks') {
        if (!isOwner) return reply('❌ Owner only 👑');
        if (args[1] === 'on' || args[1] === 'warn') { settings.antilink = true; settings.antilinkAction = 'warn'; saveSettings(); await reply('✅ Antilink ON - WARN MODE 🔗\n1st link = Delete + Warn\n2nd link = Delete + Kick\nBot must be admin.'); }
        else if (args[1] === 'kick') { settings.antilink = true; settings.antilinkAction = 'kick'; saveSettings(); await reply('✅ Antilink ON - KICK MODE 🔗\n1st link = Delete + Kick instantly!'); }
        else if (args[1] === 'off') { settings.antilink = false; saveSettings(); await reply('❌ Antilink OFF'); }
        else await reply(`🔗 Antilink: ${settings.antilink ? 'ON ✅ (' + settings.antilinkAction + ')' : 'OFF ❌'}\n.antilink on / warn / kick / off`);
        return;
      }
      if (cmd === 'antigcban' || cmd === 'antiban' || cmd === 'agb') {
        if (!isOwner) return reply('❌ Owner only 👑');
        if (args[1] === 'on') { settings.antigcban = true; saveSettings(); await reply('✅ Antigcban ON 🛡️\n• Weird / crash messages = Remove\n• Bot users (not admin) = Remove\n• Group closed by non-owner = Reopen\n• Normal changes = Ignored'); }
        else if (args[1] === 'off') { settings.antigcban = false; saveSettings(); await reply('❌ Antigcban OFF'); }
        else await reply(`🛡️ Antigcban: ${settings.antigcban ? 'ON ✅' : 'OFF ❌'}\n.antigcban on / off`);
        return;
      }
      if (cmd === 'resetwarn' || cmd === 'unwarn') {
        if (!isOwner) return reply('❌ Owner only');
        const target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        if (!target) return reply('Tag someone to reset warn\nExample: `.resetwarn @user`');
        linkWarns.delete(`${from}-${target}`);
        await reply(`✅ Warn cleared for @${target.split('@')[0]}`);
        return;
      }

      const plugin = commands.get(cmd);
      if (plugin) {
        try { await plugin.execute({ sock, from, m, reply, body, args, isOwner, sender, isGroup, commands, prefix: PREFIX, OWNER }); }
        catch (e) { console.log(`Plugin ${cmd} error:`, e.message); await reply('❌ Error bro, try again.'); }
        return;
      }

      if (cmd === 'alive' || cmd === 'bot') {
        await reply(`👑 *${BOT_NAME} IS ALIVE*\n\n📍 Richards Bay, KZN\n⚡ Speed: Fast\n🤖 Owner: Da licco Sakhile\n📱 Number: +27786436908\n\nType .menu for commands`);
        return;
      }
      if (cmd === 'owner' || cmd === 'creator') {
        await reply('👑 *Owner:* Da licco Sakhile\n📱 *Username:* dalicco_sakhile1\n📍 *Location:* Richards Bay, KZN\n📱 *Number:* +27786436908\n🔗 *WhatsApp:* https://wa.me/27786436908\n🤖 *Bot:* DA-LICCO MD\nI was created by him.');
        return;
      }
      if (cmd === 'menu' || cmd === 'help') {
        await reply(`👑 *${BOT_NAME} | MENU*\n📍 Richards Bay x G4S\n\n*BOT*\n.alive - Bot alive\n.owner - Owner info\n\n*AI*\n.ai - Ask AI\n.imagine - Draw image\n.google - Search\n\n*DOWNLOAD*\n.fb - Facebook\n.ig - Instagram\n.tt - TikTok\n.song - Music\n.play - YouTube\n\n*FUN*\n.ephoto - Stylish text\n.joke - Joke\n\n*GROUP*\n.antilink on/warn/kick/off\n.antidelete on/off\n.antigcban on/off\n.antistatus on/warn/kick/off\n.resetwarn\n.delgcstatus - Delete group status (reply to it)\n\n*OWNER*\n.chatbot on/off\n.mode\n\n> Powered by Da Licco x G4S 👑`);
        return;
      }
      if (cmd === 'chatbot') {
        if (!isOwner) return reply('❌ Owner only bro');
        const val = args[1]?.toLowerCase();
        if (val === 'on') { chatbotOn = true; await reply('✅ Chatbot ON - Richards Bay mode'); }
        else if (val === 'off') { chatbotOn = false; await reply('❌ Chatbot OFF'); }
        else await reply(`Chatbot is ${chatbotOn ? 'ON ✅' : 'OFF ❌'}\nUse .chatbot on / off`);
        return;
      }
      if (cmd === 'mode') {
        if (!isOwner) return reply('❌ Owner only');
        chatbotOn = !chatbotOn;
        await reply(chatbotOn ? '✅ Chatbot ON' : '❌ Chatbot OFF');
        return;
      }

      if (cmd === 'google' || cmd === 'search' || cmd === 'g') {
        const query = args.slice(1).join(' ');
        if (!query) return reply('🔍 What should I search?\nExample: `.google Da Licco`');
        try {
          let answer = null;
          try { const ddg = await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`, { timeout: 15000 }); if (ddg.data?.AbstractText) answer = ddg.data.AbstractText; if (!answer && ddg.data?.RelatedTopics?.[0]?.Text) answer = ddg.data.RelatedTopics[0].Text; } catch(e){}
          if (!answer) { try { const wiki = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, { timeout: 15000 }); if (wiki.data?.extract) answer = wiki.data.extract; } catch(e){} }
          if (!answer) { try { const ai = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Answer search query briefly 2-3 sentences, SA style: ' + query)}?model=mistral`, { timeout: 20000 }); if (ai.data && typeof ai.data === 'string') answer = ai.data; } catch(e){} }
          if (!answer) return reply('❌ Google found nothing, try different words.');
          await reply(`🔍 *GOOGLE | G4S*\n\n*Query:* ${query}\n\n${answer.slice(0,1500)}\n\n> Da Licco x G4S 👑`);
        } catch(e){ await reply('❌ Google busy, try again.'); }
        return;
      }

      if (cmd === 'imagine' || cmd === 'draw' || cmd === 'img') {
        const prompt = args.slice(1).join(' ');
        if (!prompt) return reply('🎨 What should I draw?\nExample: `.imagine a lion in Richards Bay`');
        try {
          const seed = Math.floor(Math.random()*9999999);
          const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt + ', high quality, detailed, vibrant')}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true`;
          const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000 });
          await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `🎨 *IMAGINE | G4S*\nPrompt: ${prompt}\n\n> Da Licco x G4S 👑` }, { quoted: m });
        } catch(e){ await reply('❌ Drawing failed, Pollinations busy. Try again in 10 sec.'); }
        return;
      }

      if (cmd === 'fb' || cmd === 'facebook') {
        const url = args[1];
        if (!url) return reply('📥 Send FB link\nExample: `.fb https://facebook.com/...`');
        try {
          const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/fbdl?url=${encodeURIComponent(url)}`, { timeout: 60000 });
          const video = res.data?.result?.video || res.data?.video || res.data?.download;
          if (video) await sock.sendMessage(from, { video: { url: video }, caption: '📥 *FB | G4S*\n> Da Licco 👑' }, { quoted: m });
          else await reply('❌ FB failed, try again. Link must be public.');
        } catch(e){ await reply('❌ FB failed, Adeel is sleeping. Try again.'); }
        return;
      }
      if (cmd === 'ig' || cmd === 'insta' || cmd === 'instagram') {
        const url = args[1];
        if (!url) return reply('📥 Send IG link\nExample: `.ig https://instagram.com/...`');
        try {
          const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/igdl?url=${encodeURIComponent(url)}`, { timeout: 60000 });
          const video = res.data?.result?.video || res.data?.result?.url || res.data?.video;
          if (video) await sock.sendMessage(from, { video: { url: video }, caption: '📥 *IG | G4S*\n> Da Licco 👑' }, { quoted: m });
          else await reply('❌ IG failed, try again. Link must be public.');
        } catch(e){ await reply('❌ IG failed, Adeel is sleeping. Try again.'); }
        return;
      }
      if (cmd === 'tt' || cmd === 'tiktok') {
        const url = args[1];
        if (!url) return reply('📥 Send TikTok link\nExample: `.tt https://tiktok.com/...`');
        try {
          const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/tiktok?url=${encodeURIComponent(url)}`, { timeout: 60000 });
          const video = res.data?.result?.video || res.data?.video;
          if (video) await sock.sendMessage(from, { video: { url: video }, caption: '📥 *TT | G4S*\n> Da Licco 👑' }, { quoted: m });
          else await reply('❌ TT failed, try again.');
        } catch(e){ await reply('❌ TT failed, try again.'); }
        return;
      }

      if (cmd === 'ephoto' || cmd === 'ephoto1') {
        const text = args.slice(1).join(' ');
        if (!text) return reply('✨ Type text\nExample: `.ephoto Da Licco`');
        try {
          const url = `https://image.pollinations.ai/prompt/${encodeURIComponent('neon glowing text "' + text + '" on black background, stylish, Richards Bay style')}?width=1024&height=512&model=flux&nologo=true`;
          const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000 });
          await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `✨ *EPHOTO | G4S*\n> Da Licco 👑` }, { quoted: m });
        } catch(e){ await reply('❌ Ephoto failed, try again.'); }
        return;
      }

      if (cmd === 'ai' || cmd === 'gpt' || cmd === 'ask' || cmd === 'chat') {
        const q = args.slice(1).join(' ');
        if (!q) return reply("Ask me something bro 😎\nExample: `.ai who is the best in KZN?`");
        const lower = q.toLowerCase();
        if (lower.includes('owner') || lower.includes('who made you') || lower.includes('who is da licco')) {
          await reply('👑 *Owner:* Da licco Sakhile\n📱 *Username:* dalicco_sakhile1\n📱 *Number:* +27786436908\n🤖 *Bot:* DA-LICCO MD\nI was created by him.');
          return;
        }
        let answer = null;
        try { const r = await axios.get(`https://adeel-xtech-api.onrender.com/api/gpt?q=${encodeURIComponent(q)}`, { timeout: 30000 }); answer = r.data?.result?.response || r.data?.result?.answer || (typeof r.data?.result === 'string' ? r.data.result : null); if (answer) { await reply(answer); return; } } catch(e){}
        for (const model of ['openai','mistral','llama']) {
          try { const r = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Richards Bay KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + q)}?model=${model}`, { timeout: 25000 }); if (r.data && typeof r.data === 'string' && r.data.length > 5) { answer = r.data; break; } } catch(e){}
        }
        if (answer) await reply(answer); else await reply('❌ Brain lag bro, try again in 10 sec.');
        return;
      }

      return;
    }

    if (chatbotOn) {
      const isMentioned = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.includes(sock.user.id);
      const isReplyToBot = m.message.extendedTextMessage?.contextInfo?.participant === sock.user.id;
      const shouldReply = !isGroup || isMentioned || isReplyToBot;
      if (shouldReply) {
        try {
          if (!chatHistory[from]) chatHistory[from] = [];
          chatHistory[from].push({ role: 'user', content: body });
          if (chatHistory[from].length > 10) chatHistory[from] = chatHistory[from].slice(-10);
          let aiReply = null;
          for (const model of ['openai','mistral','llama']) {
            try {
              const prompt = `You are Da Licco, funny cool SA bot from Richards Bay KZN, mix English + Zulu slang, short replies max 2 sentences. Chat: ${chatHistory[from].map(h => h.content).join(' | ')} User: ${body}`;
              const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=${model}`, { timeout: 20000 });
              if (res.data && typeof res.data === 'string' && res.data.length > 5 && !res.data.includes('<!DOCTYPE')) { aiReply = res.data; break; }
            } catch(e){}
          }
          if (aiReply) { chatHistory[from].push({ role: 'assistant', content: aiReply }); await reply(aiReply); }
        } catch(e){ console.log('Chatbot error:', e.message); }
      }
    }
  });
}
start(); 
