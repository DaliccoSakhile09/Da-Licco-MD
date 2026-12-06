const express = require('express');
const fs = require('fs-extra');
const path = require('path');
const pino = require('pino');
const axios = require('axios');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion, downloadContentFromMessage } = require('@whiskeysockets/baileys');

const app = express();
app.use(express.json());
app.use(express.static('public'));
const PORT = process.env.PORT || 3000;

const OWNER = process.env.OWNER_NUMBER || "27786436908";
const BOT_IMAGE_PATH = path.join(__dirname, 'IMG-20261116-WA0069.jpg');
const sessions = new Map();
let settings = { antilink: false, antidelete: false, antistatus: false, autoviewstatus: false, autoreact: false, antibot: false, autoread: false, alwaysonline: false, anticrash: true };

global.antiCrash = true;
global.welcomeGroups = global.welcomeGroups || new Set();
global.goodbyeGroups = global.goodbyeGroups || new Set();
global.viewOnceCache = global.viewOnceCache || new Map();

function loadJson(file, def){ try{ return JSON.parse(fs.readFileSync(path.join(__dirname, file))); }catch{ return def; } }
function saveJson(file, data){ fs.writeFileSync(path.join(__dirname, file), JSON.stringify(data, null, 2)); }

// ===== PLUGIN LOADER - NO STALK =====
const commands = new Map();
const cmdDir = path.join(__dirname, 'commands');
if (fs.existsSync(cmdDir)) {
  for (const file of fs.readdirSync(cmdDir).filter(f => f.endsWith('.js') && f !== 'ephoto-scraper.js' && !f.toLowerCase().includes('stalk'))) {
    try {
      const cmd = require(path.join(cmdDir, file));
      if (cmd.name) {
        if (cmd.name.toLowerCase().includes('stalk')) continue;
        commands.set(cmd.name, cmd);
        const aliases = cmd.alias || cmd.aliases || [];
        if (Array.isArray(aliases)) aliases.forEach(a => { if (!a.toLowerCase().includes('stalk')) commands.set(a, cmd); });
        console.log('✅ Loaded command:', cmd.name);
      }
    } catch(e){ console.log('❌ Failed', file, e.message); }
  }
}

const MENU = `*╭─═══════════════⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┋❁┋. ʙᴏᴛ ɴᴀᴍᴇ: DA-LICCO MD*
*┋❁┋. ᴄᴏᴍᴍᴀɴᴅs: 200+*
*┋❁┋. ᴅᴇᴠ : Da licco Sakhile*
*┋❁┋. ᴘʟᴀᴛғᴏʀᴍ: LINUX*
*┋❁┋. ᴏᴡɴᴇʀ : dalicco_sakhile1*
*┋❁┋. ᴍᴏᴅᴇ: PUBLIC*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰══════════════════⍟*

*╭─❍═══ ⃟ ⃟ ⃟     AI     ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_ai_*
*┇*✾┋. *_gpt_*
*┇*✾┋. *_gemini_*
*┇*✾┋. *_imagine_*
*┇*✾┋. *_draw_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟    OWNER    ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_vv_*  *_vv2_*
*┇*✾┋. *_delstatus_*
*┇*✾┋. *_antilink on/off_*
*┇*✾┋. *_antidelete on/off_*
*┇*✾┋. *_antistatus on/off_*
*┇*✾┋. *_autoviewstatus on/off_*
*┇*✾┋. *_autoreact on/off_*
*┇*✾┋. *_antibot on/off_*
*┇*✾┋. *_autoread_*  *_alwaysonline_*
*┇*✾┋. *_block_*  *_unblock_*
*┇*✾┋. *_ping_*  *_alive_*  *_uptime_*
*┇*✾┋. *_menu_*  *_repo_*  *_botimage_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟    GAME    ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_heist_*  *_rob_*  *_steal_*
*┇*✾┋. *_bal_*  *_balance_*  *_coins_*
*┇*✾┋. *_daily_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟   DOWNLOAD   ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_play_*  *_song_*  *_tiktok_*
*┇*✾┋. *_ig_*  *_fb_*  *_youtube_*
*┇*✾┋. *_apk_*  *_spotify_*  *_pinterest_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟     GROUP     ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_kick_*  *_add_*  *_tagall_*
*┇*✾┋. *_promote_*  *_demote_*
*┇*✾┋. *_mute_*  *_unmute_*
*┇*✾┋. *_welcome_*  *_goodbye_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟     TOOLS     ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_sticker_*  *_toimage_*
*┇*✾┋. *_qrcode_*  *_weather_*
*┇*✾┋. *_define_*  *_tts_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟     FUN     ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_joke_*  *_quote_*  *_advice_*
*┇*✾┋. *_dare_*  *_flirt_*  *_shayari_*
*┇*✾┋. *_hack_*  *_happy_*  *_sad_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟     EPHOTO     ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_neon_*  *_comic_*  *_dragon_*
*┇*✾┋. *_glitch_*  *_glass_*  *_naruto_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

*╭─❍══ ⃟ ⃟ ⃟     SEARCH     ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_movie_*  *_weather_*
*┇*✾┋. *_google_*  *_search_*
*┇*✾╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
*╰═══════════════════⍟*

> Powered by Da licco Sakhile`;

async function startBot(number) {
  if (sessions.has(number)) return sessions.get(number);
  const sessionPath = path.join(__dirname, 'sessions', number);
  await fs.ensureDir(sessionPath);
  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
  let version;
  try { const v = await fetchLatestBaileysVersion(); version = v.version; console.log(`Using WA version: ${version.join('.')}`); } catch (e) { console.log('Could not fetch WA version, using default'); version = undefined; }
  const sock = makeWASocket({ auth: state, version: version, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), printQRInTerminal: false, syncFullHistory: false, markOnlineOnConnect: true, generateHighQualityLinkPreview: true });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'open') console.log(`✅ ${number} ONLINE`);
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const isLoggedOut = statusCode === DisconnectReason.loggedOut;
      const isRegistered = sock.authState.creds.registered;
      if (isLoggedOut) { console.log(`❌ ${number} LOGGED OUT - clearing session`); sessions.delete(number); fs.remove(sessionPath).catch(()=>{}); return; }
      if (isRegistered) { console.log(`🔄 ${number} disconnected, reconnecting...`); sessions.delete(number); setTimeout(() => startBot(number), 3000); }
      else { console.log(`⏳ ${number} not linked yet, keeping session for pairing`); }
    }
  });

  // ===== NEW WELCOME / GOODBYE WITH IMAGE =====
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    try {
      const meta = await sock.groupMetadata(id).catch(()=>null);
      const groupName = meta?.subject || 'this group';
      for (const p of participants) {
        const tag = '@' + p.split('@')[0];
        let pp = '';
        try { pp = await sock.profilePictureUrl(p, 'image'); } catch { pp = ''; }
        if (action === 'add' && global.welcomeGroups.has(id)) {
          const url = `https://adeel-xtech-api.onrender.com/api/welcome-goodbye-image?name=${encodeURIComponent(tag)}&type=welcome&profile=${encodeURIComponent(pp)}&group=${encodeURIComponent(groupName)}`;
          await sock.sendMessage(id, { image: { url }, caption: `👋 Welcome ${tag} to *${groupName}*!\nType .menu to see commands`, mentions: [p] }).catch(async () => { await sock.sendMessage(id, { text: `👋 Welcome ${tag} to *${groupName}*!\nType .menu to see commands`, mentions: [p] }); });
        }
        if (action === 'remove' && global.goodbyeGroups.has(id)) {
          const url = `https://adeel-xtech-api.onrender.com/api/welcome-goodbye-image?name=${encodeURIComponent(tag)}&type=goodbye&profile=${encodeURIComponent(pp)}&group=${encodeURIComponent(groupName)}`;
          await sock.sendMessage(id, { image: { url }, caption: `👋 Goodbye ${tag}, we will miss you!`, mentions: [p] }).catch(async () => { await sock.sendMessage(id, { text: `👋 Goodbye ${tag}, we will miss you!`, mentions: [p] }); });
        }
      }
    } catch(e){ console.log('welcome error', e.message); }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (let m of messages) {
      try {
      // ===== REAL VV - AUTO SAVE =====
      try {
        const vo = m.message?.viewOnceMessageV2?.message || m.message?.viewOnceMessage?.message || m.message?.viewOnceMessageV2Extension?.message;
        if (vo) {
          const img = vo.imageMessage; const vid = vo.videoMessage; const aud = vo.audioMessage;
          const type = img ? 'image' : vid ? 'video' : aud ? 'audio' : null;
          const msgObj = img || vid || aud;
          if (type && msgObj) {
            const stream = await downloadContentFromMessage(msgObj, type);
            let buf = Buffer.from([]);
            for await (const c of stream) buf = Buffer.concat([buf, c]);
            global.viewOnceCache.set(m.key.id, { type, buffer: buf });
            console.log(`💾 Saved View Once ${type} - ID: ${m.key.id}`);
            if (global.viewOnceCache.size > 20) { const firstKey = global.viewOnceCache.keys().next().value; global.viewOnceCache.delete(firstKey); }
          }
        }
      } catch(e) { console.log('Auto VV save failed:', e.message); }

      if (m.key.remoteJid === 'status@broadcast') {
        if (settings.autoviewstatus) await sock.readMessages([m.key]).catch(()=>{});
        if (settings.autoreact) await sock.sendMessage(m.key.remoteJid, { react: { text: '🔥', key: m.key } }).catch(()=>{});
        continue;
      }
      if (!m.message) continue;
      const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || "";
      // Anti-Crash
      if (settings.anticrash !== false && global.antiCrash !== false) {
        try {
          const mentions = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.length || 0;
          const captionLen = (m.message.imageMessage?.caption || m.message.videoMessage?.caption || '').length;
          const msgSize = JSON.stringify(m).length;
          if ((text || '').length > 50000) { console.log('🛡️ Anti-Crash: Blocked long text'); continue; }
          if (captionLen > 20000) { console.log('🛡️ Anti-Crash: Blocked long caption'); continue; }
          if (mentions > 100) { console.log('🛡️ Anti-Crash: Blocked mass mention'); continue; }
          if (msgSize > 200000) { console.log('🛡️ Anti-Crash: Blocked oversized msg'); continue; }
        } catch(e) {}
      }
      if (m.key.fromMe && !text.startsWith(".")) continue;
      if (settings.autoread) await sock.readMessages([m.key]).catch(()=>{});
      if (settings.antibot && m.key.remoteJid.endsWith('@g.us') && m.key.id.startsWith('BAE5')) { await sock.groupParticipantsUpdate(m.key.remoteJid, [m.key.participant], 'remove').catch(()=>{}); }
      if (settings.antilink && m.key.remoteJid.endsWith('@g.us') && /https?:\/\/|wa\.me|t\.me/.test(text)) { await sock.sendMessage(m.key.remoteJid, { delete: m.key }).catch(()=>{}); continue; }
      if (!text.startsWith('.')) {
        let chatbotData = loadJson('chatbot.json', {});
        const fromTmp = m.key.remoteJid;
        if (chatbotData[fromTmp] === true && text && !m.key.fromMe) {
          try { const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Stanger KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + text)}?model=openai`, { timeout: 30000 }); await sock.sendMessage(fromTmp, { text: res.data }, { quoted: m }); } catch {}
        }
        continue;
      }
      const args = text.slice(1).trim().split(' ');
      const cmd = args[0].toLowerCase();
      const arg = args[1]?.toLowerCase();
      const from = m.key.remoteJid;
      const senderId = m.key.participant || m.key.remoteJid;
      const ownerNumClean = String(OWNER).replace(/[^0-9]/g, '');
      const rawSender = m.key.participant || m.key.remoteJid || '';
      const senderNumClean = String(rawSender).split('@')[0].replace(/[^0-9]/g, '');
      const isOwner = m.key.fromMe || senderNumClean === ownerNumClean || m.key.participant?.includes(OWNER) || m.key.remoteJid.includes(OWNER) || from.includes(OWNER) || senderNumClean.endsWith(ownerNumClean.slice(-9));
      const reply = (t) => { if (typeof t === 'string') return sock.sendMessage(from, { text: t }, { quoted: m }); return sock.sendMessage(from, t, { quoted: m }); };
      let modeData = loadJson('mode.json', { mode: 'public' });
      if (modeData.mode === 'private' && !isOwner && cmd !== 'mode') continue;

      // Block stalk
      if (cmd.includes('stalk')) { await reply('❌ Stalk commands are disabled'); continue; }

      if (cmd === 'mode') {
        if (!isOwner) { await reply("❌ Only owner can change mode 👑"); continue; }
        let md = loadJson('mode.json', { mode: 'public' });
        if (arg === 'private') { md.mode = 'private'; saveJson('mode.json', md); await reply("🔒 Mode: PRIVATE\nOnly you can use me now."); continue; }
        if (arg === 'public') { md.mode = 'public'; saveJson('mode.json', md); await reply("🌍 Mode: PUBLIC\nEveryone can use me now."); continue; }
        await reply(`Current mode: ${md.mode.toUpperCase()}\n\n.mode public - Everyone\n.mode private - Only owner`); continue;
      }
      if (cmd === 'chatbot' || cmd === 'autochat') {
        let cd = loadJson('chatbot.json', {});
        if (arg === 'on') { cd[from] = true; saveJson('chatbot.json', cd); await reply("✅ Chatbot ON 🤖"); continue; }
        if (arg === 'off') { delete cd[from]; saveJson('chatbot.json', cd); await reply("❌ Chatbot OFF 😴"); continue; }
        await reply(`🤖 Chatbot is: ${cd[from] ? "ON ✅" : "OFF ❌"}\n\n.chatbot on / .chatbot off`); continue;
      }
      if (cmd === 'ai' || cmd === 'gpt' || cmd === 'ask' || cmd === 'chat') {
        const prompt = args.slice(1).join(' ');
        if (!prompt) { await reply("Ask me something bro 😎\nExample: `.ai who is the best in KZN?`"); continue; }
        await reply("🧠 Thinking...");
        try { const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Stanger KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + prompt)}?model=openai`, { timeout: 30000 }); await reply(res.data); } catch { await reply("❌ Brain lag, try again in 1 min"); }
        continue;
      }

      // ===== GAMES =====
      if (cmd === 'heist' || cmd === 'rob' || cmd === 'steal') {
        let eco = loadJson('economy.json', {}); let cool = loadJson('heist-cooldown.json', {});
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        const now = Date.now(); const last = cool[senderId] || 0; const wait = 5*60*1000;
        if (now - last < wait) { await reply(`⏳ Wait ${Math.ceil((wait-(now-last))/60000)} min(s) before you rob again 👀`); continue; }
        cool[senderId] = now; saveJson('heist-cooldown.json', cool);
        const success = Math.random() < 0.45;
        const places = ['KFC Stanger','FNB Bank','Spar','Casino','Shoprite',"Da Licco's House"];
        const place = places[Math.floor(Math.random()*places.length)];
        if (success) { const won = Math.floor(Math.random()*4500)+500; eco[senderId].coins += won; saveJson('economy.json', eco); await reply(`🎭 *HEIST SUCCESS!*\n\nYou robbed ${place} 🚕💨\n\n💰 Stolen: R${won}\n💼 Balance: R${eco[senderId].coins}`); }
        else { const lost = Math.floor(Math.random()*800)+200; eco[senderId].coins = Math.max(0, eco[senderId].coins-lost); saveJson('economy.json', eco); await reply(`🚨 *CAUGHT!*\n\nSAPS caught you at ${place}! Paid R${lost} bail.\n\n💼 Balance: R${eco[senderId].coins}`); }
        continue;
      }
      if (cmd === 'bal' || cmd === 'balance' || cmd === 'coins' || cmd === 'money') { let eco = loadJson('economy.json', {}); const user = eco[senderId] || { coins: 1000 }; await reply(`💰 *YOUR BALANCE*\n\n💵 Coins: R${user.coins}\n\nUse .heist to rob, .daily for free coins`); continue; }
      if (cmd === 'daily') {
        let eco = loadJson('economy.json', {}); let daily = loadJson('daily.json', {});
        const now = Date.now(); const last = daily[senderId] || 0;
        if (now - last < 24*60*60*1000) { await reply("❌ You already claimed today! Come back tomorrow."); continue; }
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        eco[senderId].coins += 1000; daily[senderId] = now; saveJson('economy.json', eco); saveJson('daily.json', daily);
        await reply(`🎁 *DAILY REWARD!*\n\n+ R1000 coins!\n💼 Balance: R${eco[senderId].coins}`); continue;
      }

      if (cmd === 'welcome') { if (arg === 'on') { global.welcomeGroups.add(from); await reply("✅ Welcome ON"); } else if (arg === 'off') { global.welcomeGroups.delete(from); await reply("❌ Welcome OFF"); } else await reply(`Welcome is: ${global.welcomeGroups.has(from) ? "ON ✅" : "OFF ❌"}\n.welcome on / off`); continue; }
      if (cmd === 'goodbye') { if (arg === 'on') { global.goodbyeGroups.add(from); await reply("✅ Goodbye ON"); } else if (arg === 'off') { global.goodbyeGroups.delete(from); await reply("❌ Goodbye OFF"); } else await reply(`Goodbye is: ${global.goodbyeGroups.has(from) ? "ON ✅" : "OFF ❌"}\n.goodbye on / off`); continue; }
      if (cmd === 'anticrash') { settings.anticrash = arg !== 'off'; global.antiCrash = settings.anticrash; await reply(`🛡️ Anti-Crash ${settings.anticrash ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'alwaysonline') { settings.alwaysonline = arg === 'on'; await reply(`AlwaysOnline ${settings.alwaysonline ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'myid') { await reply(`Your ID:\nparticipant: ${m.key.participant || 'none'}\nremoteJid: ${m.key.remoteJid}\nfromMe: ${m.key.fromMe}\nisOwner: ${isOwner}`); continue; }

      const plugin = commands.get(cmd);
      if (plugin) { try { await plugin.execute({ sock, from, m, reply, args, arg, command: cmd, body: text, OWNER, isOwner, downloadContentFromMessage, commands, MENU, settings }); } catch(e){ await reply('Error: ' + e.message).catch(()=>{}); } continue; }

      if (cmd === 'menu') {
        try { const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH); await sock.sendMessage(from, { image: imgBuffer, caption: MENU }, { quoted: m }); } catch(e) { await reply(MENU); }
        continue;
      }
      // ===== FANCY PING =====
      if (cmd === 'ping') {
        const start = Date.now();
        const sent = await sock.sendMessage(from, { text: '*𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 𝙏𝙚𝙨𝙩𝙞𝙣𝙜 𝙎𝙥𝙚𝙚𝙙...* 💨' }, { quoted: m });
        const latency = Date.now() - start;
        await sock.sendMessage(from, { text: `*𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 ${latency}ms 💨*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ 👑`, edit: sent.key }).catch(async () => { await reply(`*𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 ${latency}ms 💨*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ 👑`); });
        continue;
      }
      // ===== FANCY UPTIME =====
      if (cmd === 'uptime') {
        const sec = Math.floor(process.uptime());
        const d = Math.floor(sec / 86400); const h = Math.floor((sec % 86400) / 3600); const mi = Math.floor((sec % 3600) / 60); const s = sec % 60;
        const up = `${d}d ${h}h ${mi}m ${s}s`;
        const start = Date.now();
        const sent = await sock.sendMessage(from, { text: '*𝘾𝙝𝙚𝙘𝙠𝙞𝙣𝙜 𝙐𝙥𝙩𝙞𝙢𝙚...* ⏱️' }, { quoted: m });
        const latency = Date.now() - start;
        const upText = `*╭─ ⏱️ 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 𝙐𝙋𝙏𝙄𝙈𝙀 ─╮*\n*│*\n*│ ⏰ 𝙍𝙪𝙣𝙣𝙞𝙣𝙜: ${up}*\n*│ ⚡ 𝙎𝙥𝙚𝙚𝙙: ${latency}ms*\n*│ 🖥️ 𝙋𝙡𝙖𝙩𝙛𝙤𝙧𝙢: 𝙍𝙚𝙣𝙙𝙚𝙧 / 𝙇𝙞𝙣𝙪𝙭*\n*│*\n*╰────────────────╯*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ 👑`;
        await sock.sendMessage(from, { text: upText, edit: sent.key }).catch(async () => { await reply(upText); });
        continue;
      }
      // ===== FANCY ALIVE =====
      if (cmd === 'alive') {
        const start = Date.now();
        const sent = await sock.sendMessage(from, { text: '*𝘾𝙝𝙚𝙘𝙠𝙞𝙣𝙜 𝙞𝙛 𝙄’𝙢 𝘼𝙡𝙞𝙫𝙚...* 👀' }, { quoted: m });
        const latency = Date.now() - start;
        const sec = Math.floor(process.uptime());
        const h = Math.floor(sec / 3600); const mi = Math.floor((sec % 3600) / 60); const s = sec % 60;
        let md = loadJson('mode.json', { mode: 'public' });
        const aliveText = `*╭━━━━━━━━━━━━━━━━╮*\n*┃  🤖 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊 𝙈𝘿  ┃*\n*╰━━━━━━━━━━━━━━━━╯*\n\n*✅ 𝙄’𝙢 𝘼𝙡𝙞𝙫𝙚 & 𝙊𝙣𝙡𝙞𝙣𝙚!*\n\n*⚡ 𝙎𝙥𝙚𝙚𝙙: ${latency}ms 💨*\n*⏱️ 𝙐𝙥𝙩𝙞𝙢𝙚: ${h}h ${mi}m ${s}s*\n*⚙️ 𝙈𝙤𝙙𝙚: ${md.mode.toUpperCase()}*\n*👑 𝙊𝙬𝙣𝙚𝙧: 𝘿𝙖 𝙇𝙞𝙘𝙘𝙤 𝙎𝙖𝙠𝙝𝙞𝙡𝙚*\n*📱 𝙉𝙪𝙢𝙗𝙚𝙧: +27786436908*\n\n*𝙏𝙮𝙥𝙚 .𝙢𝙚𝙣𝙪 𝙛𝙤𝙧 𝙘𝙤𝙢𝙢𝙖𝙣𝙙𝙨*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ — ʙᴜɪʟᴛ ғʀᴏᴍ sᴄʀᴀᴛᴄʜ 👑`;
        await sock.sendMessage(from, { text: aliveText, edit: sent.key }).catch(async () => { await reply(aliveText); });
        continue;
      }
      if (cmd === 'repo' || cmd === 'sc' || cmd === 'script' || cmd === 'source') {
        const repoText = `*╭━━━━━━━━━━━━━━━━╮*\n*┃  💻 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊 𝙈𝘿  ┃*\n*╰━━━━━━━━━━━━━━━━╯*\n\n*📦 𝙍𝙀𝙋𝙊: 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿*\n\n*🔗 𝙇𝙞𝙣𝙠: https://github.com/DaliccoSakhile09/Da-Licco-MD*\n*⭐ 𝙎𝙩𝙖𝙧: 𝙋𝙡𝙚𝙖𝙨𝙚 𝙨𝙩𝙖𝙧 𝙩𝙝𝙚 𝙧𝙚𝙥𝙤*\n*🍴 𝙁𝙤𝙧𝙠: 𝙁𝙤𝙧𝙠 𝙖𝙣𝙙 𝙙𝙚𝙥𝙡𝙤𝙮 𝙮𝙤𝙪𝙧 𝙤𝙬𝙣*\n\n*👑 𝙊𝙬𝙣𝙚𝙧: 𝘿𝙖 𝙇𝙞𝙘𝙘𝙤 𝙎𝙖𝙠𝙝𝙞𝙡𝙚*\n*📱 𝙉𝙪𝙢𝙗𝙚𝙧: +27786436908*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ 👑`;
        try { const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH); await sock.sendMessage(from, { image: imgBuffer, caption: repoText }, { quoted: m }); } catch(e) { await reply(repoText); }
        continue;
      }
      if (cmd === 'owner') { await reply('👑 *OWNER INFO*\n\n👤 Name: Da Licco Sakhile\n🆔 Tag: dalicco_sakhile1\n📱 Number: +27786436908\n🔗 WhatsApp: https://wa.me/27786436908\n\n> Powered by Da Licco 👑'); continue; }
      if (cmd === 'botimage' || cmd === 'botpic' || cmd === 'botimg') {
        try { const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH); await sock.sendMessage(from, { image: imgBuffer, caption: `🤖 *DA-LICCO MD*\n\n👑 Owner: Da Licco Sakhile\n📱 Owner: +27786436908\n🔗 https://wa.me/27786436908\n\nType .menu to see commands` }, { quoted: m }); } catch(e){ await reply('Botimage failed - file not found: ' + e.message); }
        continue;
      }
      if (cmd === 'antilink') { settings.antilink = arg === 'on'; await reply(`Antilink ${settings.antilink ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'antidelete') { settings.antidelete = arg === 'on'; await reply(`Antidelete ${settings.antidelete ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'antistatus') { settings.antistatus = arg === 'on'; await reply(`Antistatus ${settings.antistatus ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'autoviewstatus') { settings.autoviewstatus = arg === 'on'; await reply(`AutoViewStatus ${settings.autoviewstatus ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'autoreact') { settings.autoreact = arg === 'on'; await reply(`AutoReact ${settings.autoreact ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'antibot') { settings.antibot = arg === 'on'; await reply(`Antibot ${settings.antibot ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'autoread') { settings.autoread = arg === 'on'; await reply(`AutoRead ${settings.autoread ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'delstatus') { await sock.sendMessage('status@broadcast', { delete: m.key }).catch(()=>{}); await reply('Status deleted ✅'); }

      // ===== REAL VV =====
      if (cmd === 'vv' || cmd === 'vv2') {
        const quotedId = m.message.extendedTextMessage?.contextInfo?.stanzaId;
        const cached = quotedId ? global.viewOnceCache.get(quotedId) : null;
        const fallback = !cached && global.viewOnceCache.size > 0 ? [...global.viewOnceCache.values()].pop() : null;
        const data = cached || fallback;
        if (!data) { await reply('❌ No ViewOnce found.\nSend a ViewOnce first, then reply to it with .vv'); continue; }
        if (data.type === 'image') await sock.sendMessage(from, { image: data.buffer, caption: '👀 ViewOnce recovered by DA-LICCO MD' }, { quoted: m });
        else if (data.type === 'video') await sock.sendMessage(from, { video: data.buffer, caption: '👀 ViewOnce recovered by DA-LICCO MD' }, { quoted: m });
        else if (data.type === 'audio') await sock.sendMessage(from, { audio: data.buffer, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
        continue;
      }
      if (cmd === 'tagall' && from.endsWith('@g.us')) {
        const meta = await sock.groupMetadata(from); const mentions = meta.participants.map(p=>p.id);
        await sock.sendMessage(from, { text: '📢 *TAG ALL*\n' + mentions.map(x=>'@'+x.split('@')[0]).join('\n'), mentions });
      }
      if (cmd === 'kick' && from.endsWith('@g.us')) {
        let target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || m.message.extendedTextMessage?.contextInfo?.participant;
        if (target) await sock.groupParticipantsUpdate(from, [target], 'remove');
      }
      if (cmd === 'sticker') {
        try {
          const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;
          const direct = m.message.imageMessage;
          const img = quoted || direct;
          if (!img) { await reply('Send / reply to an image with .sticker'); }
          else { const stream = await downloadContentFromMessage(img, 'image'); let buffer = Buffer.from([]); for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]); await sock.sendMessage(from, { sticker: buffer }, { quoted: m }); }
        } catch(e){ await reply('Sticker failed: ' + e.message); }
      }
      } catch (err) { console.log('Message handler error (anti-crash caught):', err.message); }
    }
  });
  sessions.set(number, sock);
  return sock;
}

// ===== FIXED: WAIT FOR REAL SOCKET - FOR FRESH DEPLOY WITH NO SESSION =====
function waitForSocketReady(sock, timeoutMs = 20000) {
  return new Promise((resolve) => {
    if (sock.ws && sock.ws.readyState === 1) return resolve(true);
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(timer); sock.ev.off('connection.update', onUpdate); resolve(true); } };
    const timer = setTimeout(finish, timeoutMs);
    const onUpdate = (u) => { if (u.connection === 'connecting' || u.connection === 'open' || u.qr) finish(); };
    sock.ev.on('connection.update', onUpdate);
  });
}

app.post('/pair', async (req, res) => {
  try {
    let { number } = req.body;
    number = String(number).replace(/[^0-9]/g, '');
    if (!number) return res.json({ error: 'Enter number' });

    let oldSock = sessions.get(number);
    if (oldSock && oldSock.authState?.creds?.registered) return res.json({ success: 'Already linked - bot is ONLINE' });

    // Fresh socket every tap - Baileys only allows 1 code per socket
    if (oldSock) { try { oldSock.ws?.close(); } catch {} try { oldSock.end?.(); } catch {} sessions.delete(number); await new Promise(r => setTimeout(r, 1500)); }

    console.log(`🔄 Starting fresh socket for ${number} - no session yet`);
    const sock = await startBot(number);
    if (sock.authState.creds.registered) return res.json({ success: 'Already linked' });

    // MUST wait on fresh deploy - otherwise WhatsApp gives fake code = Couldn't link
    console.log(`⏳ Waiting for WhatsApp handshake for ${number}...`);
    await new Promise(r => setTimeout(r, 8000));
    await waitForSocketReady(sock, 15000);
    await new Promise(r => setTimeout(r, 2000));

    if (!sock.ws || sock.ws.readyState === 3) { sessions.delete(number); return res.json({ error: 'Socket not connected yet - wait 30 sec and tap GET CODE again' }); }

    try {
      const code = await sock.requestPairingCode(number);
      console.log(`✅ REAL Pair code for ${number}: ${code}`);
      return res.json({ code });
    } catch (e) {
      console.log(`❌ Pair failed: ${e.message}`);
      sessions.delete(number);
      return res.json({ error: 'WhatsApp not ready yet: ' + e.message + ' | Wait 30 sec and try again' });
    }
  } catch (e) { console.log("PAIR FATAL:", e.message); return res.json({ error: e.message || 'Server error' }); }
});

app.get('/sessions', (req, res) => {
  const list = [];
  for (const [num, sock] of sessions) { list.push({ number: num, registered: !!sock.authState?.creds?.registered, connected: sock.ws?.readyState === 1 }); }
  res.json({ sessions: list });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Da-licco MD running on ${PORT}`));

async function autoStartAll() {
  const sessionsDir = path.join(__dirname, 'sessions');
  await fs.ensureDir(sessionsDir);
  let folders = [];
  try { folders = fs.readdirSync(sessionsDir).filter(f => { try { return fs.statSync(path.join(sessionsDir, f)).isDirectory(); } catch { return false; } }); } catch {}
  folders = folders.filter(num => {
    const credsPath = path.join(sessionsDir, num, 'creds.json');
    if (!fs.existsSync(credsPath)) { console.log(`⏭️ Skipping ${num} - no creds.json yet (not paired)`); return false; }
    return true;
  });
  console.log(`🔄 Auto-starting ${folders.length} session(s):`, folders);
  for (const num of folders) { try { await startBot(num); console.log(`✅ Started: ${num}`); await new Promise(r => setTimeout(r, 1000)); } catch (e) { console.log(`❌ Failed to start ${num}:`, e.message); } }
}
autoStartAll(); 
