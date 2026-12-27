if (!global.crypto) global.crypto = require('crypto').webcrypto;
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

const DEFAULT_SETTINGS = { antilink: false, antilinkAction: 'warn', antidelete: false, antistatus: false, antistatusAction: 'warn', autoviewstatus: false, autoreact: false, antibot: false, autoread: false, alwaysonline: false, anticrash: true, antigcban: true };
function loadSettingsFile() {
  try {
    const file = JSON.parse(fs.readFileSync(path.join(__dirname, 'settings.json'), 'utf8'));
    return { ...DEFAULT_SETTINGS, ...file };
  } catch {
    try { fs.writeFileSync(path.join(__dirname, 'settings.json'), JSON.stringify(DEFAULT_SETTINGS, null, 2)); } catch {}
    return { ...DEFAULT_SETTINGS };
  }
}
let settings = loadSettingsFile();
function saveSettingsFile() { try { fs.writeFileSync(path.join(__dirname, 'settings.json'), JSON.stringify(settings, null, 2)); } catch {} }

global.antiCrash = true;
global.welcomeGroups = global.welcomeGroups || new Set();
global.goodbyeGroups = global.goodbyeGroups || new Set();
global.msgCache = global.msgCache || new Map();
global.gcbanTracker = global.gcbanTracker || new Map();
const linkWarns = new Map();
const deletedCache = new Map();

function loadJson(file, def){ try{ return JSON.parse(fs.readFileSync(path.join(__dirname, file))); }catch{ return def; } }
function saveJson(file, data){ fs.writeFileSync(path.join(__dirname, file), JSON.stringify(data, null, 2)); }

const commands = new Map();
const cmdDir = path.join(__dirname, 'commands');
if (fs.existsSync(cmdDir)) {
  for (const file of fs.readdirSync(cmdDir).filter(f => f.endsWith('.js') && f !== 'ephoto-scraper.js')) {
    try {
      const cmd = require(path.join(cmdDir, file));
      if (cmd.name) {
        commands.set(cmd.name, cmd);
        const aliases = cmd.alias || cmd.aliases || [];
        if (Array.isArray(aliases)) aliases.forEach(a => commands.set(a, cmd));
        console.log('✅ Loaded command:', cmd.name);
      }
    } catch(e){ console.log('❌ Failed', file, e.message); }
  }
} else { console.log('⚠️ No commands folder found!'); }

// ===== MENU - BOT INFO v2.0.0 + 110+ + CATEGORY + INFO IN OWNER =====
const MENU = `╭━━━━━━━━━━━━━━━━╮
┃  🤖 𝐆𝟒𝐒 | 𝐃𝐀-𝐋𝐈𝐂𝐂𝐎 𝐌𝐃  ┃
╰━━━━━━━━━━━━━━━━╯

┌─ 𝐁𝐨𝐭 𝐈𝐧𝐟𝐨 ─┐
│ 👤 𝐎𝐰𝐧𝐞𝐫 : 𝐃𝐚 𝐋𝐢𝐜𝐜𝐨 𝐒𝐚𝐤𝐡𝐢𝐥𝐞
│ 🆔 𝐓𝐚𝐠 : 𝐝𝐚𝐥𝐢𝐜𝐜𝐨_𝐬𝐚𝐤𝐡𝐢𝐥𝐞𝟏
│ 🛡️ 𝐒𝐪𝐮𝐚𝐝 : 𝐆𝟒𝐒
│ 💻 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦 : 𝐋𝐢𝐧𝐮𝐱
│ ⚙️ 𝐌𝐨𝐝𝐞 : 𝐏𝐮𝐛𝐥𝐢𝐜
│ 📦 𝐕𝐞𝐫𝐬𝐢𝐨𝐧 : v2.0.0
│ 📜 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : 110+
└────────────┘

╭─ 📂 𝐂𝐀𝐓𝐄𝐆𝐎𝐑𝐈𝐄𝐒 ──╮
│ .𝐥𝐢𝐟𝐞  .𝐭𝐨𝐨𝐥𝐬  .𝐠𝐚𝐦𝐞𝐬
│ .𝐬𝐚  .𝐠𝐫𝐨𝐮𝐩  .𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝
│ .𝐞𝐩𝐡𝐨𝐭𝐨  .𝐬𝐞𝐚𝐫𝐜𝐡  .𝐚𝐢
│ 📂 𝐓𝐲𝐩𝐞 .𝐥𝐢𝐟𝐞 𝐭𝐨 𝐬𝐞𝐞 𝐨𝐧𝐥𝐲 𝐋𝐈𝐅𝐄
╰─────────────╯

╭─ ✨ 𝐀𝐈 ──╮
│ .𝐚𝐢  .𝐠𝐩𝐭  .𝐜𝐡𝐚𝐭𝐛𝐨𝐭
│ .𝐦𝐨𝐝𝐞  .𝐢𝐦𝐚𝐠𝐢𝐧𝐞
╰──────────╯

╭─ 👑 𝐎𝐖𝐍𝐄𝐑 ──╮
│ .𝐯𝐯  .𝐯𝐯𝟐  .𝐝𝐞𝐥𝐬𝐭𝐚𝐭𝐮𝐬
│ .𝐚𝐧𝐭𝐢𝐥𝐢𝐧𝐤  .𝐚𝐧𝐭𝐢𝐝𝐞𝐥𝐞𝐭𝐞
│ .𝐚𝐧𝐭𝐢𝐬𝐭𝐚𝐭𝐮𝐬  .𝐚𝐮𝐭𝐨𝐯𝐢𝐞𝐰𝐬𝐭𝐚𝐭𝐮𝐬
│ .𝐚𝐮𝐭𝐨𝐫𝐞𝐚𝐜𝐭
│ .𝐚𝐮𝐭𝐨𝐫𝐞𝐚𝐝  .𝐚𝐥𝐰𝐚𝐲𝐬𝐨𝐧𝐥𝐢𝐧𝐞
│ .𝐛𝐥𝐨𝐜𝐤  .𝐮𝐧𝐛𝐥𝐨𝐜𝐤
│ .𝐝𝐞𝐥  .𝐥𝐞𝐚𝐯𝐞
│ .𝐩𝐢𝐧𝐠  .𝐚𝐥𝐢𝐯𝐞  .𝐮𝐩𝐭𝐢𝐦𝐞  .𝐦𝐞𝐧𝐮
│ .𝐨𝐰𝐧𝐞𝐫  .𝐛𝐨𝐭𝐢𝐦𝐚𝐠𝐞  .𝐫𝐞𝐩𝐨
│ .𝐦𝐲𝐢𝐝  .𝐚𝐧𝐭𝐢𝐜𝐫𝐚𝐬𝐡  .𝐢𝐧𝐟𝐨
│ .𝐬𝐮𝐝𝐨  .𝐥𝐢𝐬𝐭𝐬𝐮𝐝𝐨  .𝐝𝐞𝐥𝐬𝐮𝐝𝐨
│ 👑 𝐒𝐮𝐝𝐨 = 𝐂𝐚𝐧 𝐮𝐬𝐞 𝐛𝐨𝐭 𝐢𝐧 𝐏𝐫𝐢𝐯𝐚𝐭𝐞
╰─────────────╯

╭─ 🎭 𝐆𝐀𝐌𝐄 | 𝐆𝟒𝐒 ──╮
│ .𝐡𝐞𝐢𝐬𝐭  .𝐛𝐚𝐥  .𝐝𝐚𝐢𝐥𝐲
│ .𝐡𝐚𝐮𝐥  .𝐭𝐚𝐱𝐢  .𝐬𝐥𝐨𝐭𝐬
│ .𝐫𝐨𝐚𝐬𝐭  - 𝐑𝐨𝐚𝐬𝐭 𝐟𝐨𝐫 𝐅𝐮𝐧
│ 🛡️ 𝐆𝟒𝐒 𝐆𝐚𝐧𝐠 — 𝐏𝐥𝐚𝐲 & 𝐄𝐚𝐫𝐧
│ ⚠️ 𝐑𝐨𝐚𝐬𝐭 = 𝐆𝐚𝐦𝐢𝐧𝐠 𝐨𝐧𝐥𝐲, 𝐧𝐨 𝐡𝐚𝐫𝐝 𝐟𝐞𝐞𝐥𝐢𝐧𝐠𝐬
╰──────────╯

╭─ 💛 𝐋𝐈𝐅𝐄 ──╮
│ .𝐚𝐝𝐯𝐢𝐜𝐞  .𝐪𝐮𝐨𝐭𝐞
│ .𝐣𝐨𝐤𝐞  .𝐟𝐥𝐢𝐫𝐭
│ .𝐟𝐚𝐜𝐭  .𝐦𝐨𝐭𝐢𝐯𝐚𝐭𝐢𝐨𝐧
│ .𝐛𝐢𝐛𝐥𝐞  .𝐯𝐞𝐫𝐬𝐞
│ .𝐝𝐢𝐜𝐭𝐢𝐨𝐧𝐚𝐫𝐲  .𝐝𝐢𝐜𝐭
│ 💛 𝐋𝐢𝐯𝐞, 𝐋𝐚𝐮𝐠𝐡, 𝐋𝐨𝐯𝐞
╰──────────╯

╭─ 🇿🇦 𝐒𝐀 ──╮
│ .𝐥𝐨𝐚𝐝𝐬𝐡𝐞𝐝𝐝𝐢𝐧𝐠  .𝐧𝐞𝐰𝐬
│ .𝐥𝐨𝐚𝐝𝐬𝐡𝐞𝐝𝐝𝐢𝐧𝐠 𝐃𝐮𝐫𝐛𝐚𝐧
│ 🇿🇦 𝐖𝐡𝐨𝐥𝐞 𝐒𝐨𝐮𝐭𝐡 𝐀𝐟𝐫𝐢𝐜𝐚
╰──────────╯

╭─ 📥 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 ──╮
│ .𝐩𝐥𝐚𝐲  .𝐬𝐨𝐧𝐠  .𝐭𝐢𝐤𝐭𝐨𝐤
│ .𝐢𝐠  .𝐟𝐛  .𝐬𝐩𝐨𝐭𝐢𝐟𝐲
╰────────────────╯

╭─ 👥 𝐆𝐑𝐎𝐔𝐏 ──╮
│ .𝐭𝐚𝐠𝐚𝐥𝐥  .𝐭𝐚𝐠𝐚𝐝𝐦𝐢𝐧𝐬  .𝐤𝐢𝐜𝐤
│ .𝐰𝐞𝐥𝐜𝐨𝐦𝐞  .𝐠𝐨𝐨𝐝𝐛𝐲𝐞
│ .𝐚𝐜𝐜𝐞𝐩𝐭𝐚𝐥𝐥  .𝐫𝐞𝐣𝐞𝐜𝐭𝐚𝐥𝐥
│ .𝐝𝐞𝐥𝐠𝐜𝐬𝐭𝐚𝐭𝐮𝐬
│ .𝐚𝐧𝐭𝐢𝐠𝐜𝐛𝐚𝐧  .𝐫𝐞𝐬𝐞𝐭𝐰𝐚𝐫𝐧
╰─────────────╯

╭─ 🛠️ 𝐓𝐎𝐎𝐋𝐒 ──╮
│ .𝐬𝐭𝐢𝐜𝐤𝐞𝐫  .𝐭𝐨𝐢𝐦𝐚𝐠𝐞
│ .𝐬  - 𝐌𝐚𝐤𝐞 𝐒𝐭𝐢𝐜𝐤𝐞𝐫
│ .𝐭𝐨𝐯  - 𝐒𝐭𝐢𝐜𝐤𝐞𝐫 𝐭𝐨 𝐕𝐢𝐝𝐞𝐨
│ .𝐬𝐚𝐯𝐞  - 𝐒𝐚𝐯𝐞 𝐒𝐭𝐚𝐭𝐮𝐬
│ .𝐡𝐞𝐥𝐩  - 𝐂𝐨𝐧𝐭𝐚𝐜𝐭 𝐎𝐰𝐧𝐞𝐫
│ .𝐪𝐫𝐜𝐨𝐝𝐞  .𝐰𝐞𝐚𝐭𝐡𝐞𝐫
│ .𝐭𝐭𝐬
│ .𝐣𝐢𝐝  .𝐠𝐞𝐭𝐩𝐩  .𝐜𝐣𝐢𝐝
│ .𝐢𝐝  .𝐠𝐞𝐭𝐥𝐢𝐝  .𝐭𝐨𝐮𝐫𝐥
│ .𝐭𝐚𝐤𝐞  .𝐚𝐭𝐭𝐩
│ .𝐭𝐨𝐢𝐦𝐠  .𝐭𝐨𝐯𝐢𝐝𝐞𝐨
│ .𝐭𝐨𝐝𝐨  .𝐧𝐨𝐭𝐞
│ .𝐭𝐨𝐩𝐝𝐟  .𝐪𝐫  .𝐬𝐡𝐨𝐫𝐭𝐥𝐢𝐧𝐤
│ .𝐜𝐮𝐫𝐫𝐞𝐧𝐜𝐲  .𝐜𝐚𝐥𝐜  .𝐝𝐞𝐟𝐢𝐧𝐞
│ .𝐟𝐚𝐧𝐜𝐲 - 𝐌𝐚𝐤𝐞 𝐭𝐞𝐱𝐭 𝐟𝐚𝐧𝐜𝐲
╰────────────╯

╭─ 🎨 𝐄𝐏𝐇𝐎𝐓𝐎 ──╮
│ .𝐧𝐞𝐨𝐧  .𝐜𝐨𝐦𝐢𝐜
│ .𝐠𝐥𝐢𝐭𝐜𝐡  .𝐠𝐥𝐚𝐬𝐬  .𝐧𝐚𝐫𝐮𝐭𝐨
│ .𝐥𝐨𝐯𝐞  .𝐫𝐨𝐬𝐞  .𝐪𝐮𝐞𝐞𝐧
│ .𝐠𝐨𝐥𝐝  .𝐠𝐚𝐥𝐚𝐱𝐲  .𝐟𝐢𝐫𝐞
│ .𝐢𝐜𝐞  .𝐰𝐚𝐭𝐞𝐫  .𝐡𝐚𝐜𝐤𝐞𝐫
│ .𝐚𝐧𝐠𝐞𝐥  .𝐛𝐢𝐫𝐭𝐡𝐝𝐚𝐲  .𝐛𝐮𝐭𝐭𝐞𝐫𝐟𝐥𝐲
│ .𝐥𝐮𝐱𝐮𝐫𝐲  .𝐤𝐢𝐧𝐠  .𝐦𝐚𝐭𝐫𝐢𝐱
╰─────────────╯

╭─ 🔍 𝐒𝐄𝐀𝐑𝐂𝐇 ──╮
│ .𝐦𝐨𝐯𝐢𝐞  .𝐥𝐲𝐫𝐢𝐜𝐬
│ .𝐠𝐨𝐨𝐠𝐥𝐞  .𝐬𝐞𝐚𝐫𝐜𝐡
╰─────────────╯

> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ x 𝐆𝟒𝐒 — ʙᴜɪʟᴛ ғʀᴏᴍ sᴄʀᴀᴛᴄʜ. ʀᴇʟɪᴀʙʟᴇ ʙʏ ᴅᴇsɪɢɴ.👑 | v2.0.0`;

async function startBot(number) {
  if (sessions.has(number)) return sessions.get(number);
  settings = loadSettingsFile();
  const sessionPath = path.join(__dirname, 'sessions', number);
  await fs.ensureDir(sessionPath);
  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);

  let version;
  try {
    const v = await fetchLatestBaileysVersion();
    version = v.version;
    console.log(`Using WA version: ${version.join('.')}`);
  } catch (e) {
    console.log('Could not fetch WA version, using default');
    version = undefined;
  }

  const sock = makeWASocket({
    auth: state,
    version: version,
    logger: pino({ level: 'silent' }),
    browser: Browsers.windows('Chrome'),
    printQRInTerminal: false,
    syncFullHistory: false,
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
  });

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'open') {
      console.log(`✅ ${number} ONLINE | antilink:${settings.antilink} antidelete:${settings.antidelete} antistatus:${settings.antistatus} antigcban:${settings.antigcban}`);
      setTimeout(async () => {
        try {
          const realBotJid = number + '@s.whatsapp.net';
          console.log('📤 Sending connect msg to BOT ONLY:', realBotJid);
          const caption = `╭━━━━━━━━━━━━━━━━╮
┃  ✅ 𝐃𝐀-𝐋𝐈𝐂𝐂𝐎 𝐌𝐃 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃  ┃
╰━━━━━━━━━━━━━━━━╯

👑 *Owner:* Da Licco Sakhile
🤖 *Bot Number:* +${number}
🛡️ *Squad:* G4S
⚙️ *Mode:* PUBLIC
🕒 *Time:* ${new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' })}

━━━━━━━━━━━━━━━━━━

✅ *Bot is now ONLINE and ready.*

Type *.menu* to see all commands.
Type *.ping* to check speed.

No delays. No excuses. We build. 👑

> _Powered by Da Licco x G4S — Built from scratch._`;
          let msgContent;
          try {
            const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH);
            msgContent = { image: imgBuffer, caption };
            console.log('✅ Bot image found, sending with image');
          } catch(e) {
            console.log('⚠️ Bot image NOT found:', e.message, '- sending text only');
            msgContent = { text: caption };
          }
          try {
            await sock.sendMessage(realBotJid, msgContent);
            console.log('✅ Connect msg sent to BOT ONLY');
          } catch(e) {
            console.log('❌ Image failed:', e.message, '- trying text');
            try {
              await sock.sendMessage(realBotJid, { text: caption });
              console.log('✅ Connect TEXT sent');
            } catch(e2) {
              console.log('❌ Text failed:', e2.message, '- trying sock.user.id', sock.user?.id);
              await sock.sendMessage(sock.user.id, { text: caption }).then(() => console.log('✅ Sent via sock.user.id')).catch(e3 => console.log('❌ All failed:', e3.message));
            }
          }
        } catch(e){ console.log('Connect msg failed:', e.message); }
      }, 3000);
    }
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const isLoggedOut = statusCode === DisconnectReason.loggedOut;
      const isRegistered = sock.authState.creds.registered;
      if (isLoggedOut) {
        console.log(`❌ ${number} LOGGED OUT - clearing session`);
        sessions.delete(number);
        fs.remove(sessionPath).catch(()=>{});
        return;
      }
      if (isRegistered) {
        console.log(`🔄 ${number} disconnected, reconnecting...`);
        sessions.delete(number);
        setTimeout(() => startBot(number), 3000);
      } else {
        console.log(`⏳ ${number} not linked yet, keeping session for pairing`);
      }
    }
  });

  sock.ev.on('messages.update', async (updates) => {
    if (!settings.antidelete) return;
    for (const upd of updates) {
      try {
        const isDeleted = upd.update?.messageStubType === 1 || upd.update?.message === null;
        if (!isDeleted) continue;
        const cached = global.msgCache.get(upd.key.id);
        if (!cached) continue;
        const ownerJid = OWNER + '@s.whatsapp.net';
        await sock.sendMessage(ownerJid, { text: `🗑️ *ANTI-DELETE*\n\n👤 From: @${cached.sender.split('@')[0]}\n💬 Chat: ${cached.chat}\n📝 Deleted Message:\n${cached.text || '(media / no text)'}` , mentions: [cached.sender] }).catch(()=>{});
        if (cached.buffer && cached.type === 'image') await sock.sendMessage(ownerJid, { image: cached.buffer, caption: '🗑️ Deleted image recovered' }).catch(()=>{});
        if (cached.buffer && cached.type === 'video') await sock.sendMessage(ownerJid, { video: cached.buffer, caption: '🗑️ Deleted video recovered' }).catch(()=>{});
      } catch(e){ console.log('Antidelete error', e.message); }
    }
  });

  sock.ev.on('group-participants.update', async ({ id, participants, action, author }) => {
    try {
      if (settings.antigcban && author && action === 'remove') {
        const ownerJid = OWNER + '@s.whatsapp.net';
        const botJid = sock.user?.id?.split(':')[0] + '@s.whatsapp.net';
        const isOwnerAction = author === ownerJid || author.includes(OWNER);
        if (!isOwnerAction && author !== botJid) {
          const now = Date.now();
          const key = author + '|' + id;
          let track = global.gcbanTracker.get(key) || { count: 0, time: now };
          if (now - track.time > 10000) track = { count: 0, time: now };
          track.count += participants.length;
          track.time = now;
          global.gcbanTracker.set(key, track);
          console.log(`🛡️ G4S AntiGcban check: ${author} removed ${track.count} in 10s in ${id}`);
          if (track.count >= 2) {
            global.gcbanTracker.delete(key);
            const meta = await sock.groupMetadata(id).catch(()=>null);
            const botIsAdmin = meta?.participants?.find(p => p.id === botJid)?.admin;
            if (botIsAdmin) {
              await sock.groupParticipantsUpdate(id, [author], 'demote').catch(()=>{});
              await sock.groupParticipantsUpdate(id, [author], 'remove').catch(()=>{});
              await sock.sendMessage(id, { text: `🛡️ *G4S ANTI-GCBAN*\n\n@${author.split('@')[0]} tried to mass-kick (${track.count} people).\nAttacker removed!`, mentions: [author] }).catch(()=>{});
              return;
            }
          }
        }
      }
      const meta = await sock.groupMetadata(id).catch(()=>null);
      const groupName = meta?.subject || 'this group';
      for (const p of participants) {
        const tag = '@' + p.split('@')[0];
        if (action === 'add' && global.welcomeGroups.has(id)) await sock.sendMessage(id, { text: `👋 Welcome ${tag} to *${groupName}*!\nType .menu to see commands`, mentions: [p] });
        if (action === 'remove' && global.goodbyeGroups.has(id)) await sock.sendMessage(id, { text: `👋 Goodbye ${tag}, we will miss you!`, mentions: [p] });
      }
    } catch(e){ console.log('welcome / antigcban error', e.message); }
  });

  sock.ev.on('groups.update', async (updates) => {
    if (!settings.antigcban) return;
    for (const u of updates) {
      try {
        if (u.announce !== true) continue;
        const author = u.author || '';
        const authorNum = String(author).split('@')[0].replace(/[^0-9]/g, '');
        if (authorNum === '27786436908' || authorNum.endsWith('786436908')) continue;
        if (author === sock.user.id) continue;
        await sock.groupSettingUpdate(u.id, 'not_announcement').catch(()=>{});
        await sock.sendMessage(u.id, { text: `🛡️ *ANTIGCBAN*\n\n@${author.split('@')[0]} tried to close this group. I reopened it.\n\n📍 Richards Bay x G4S`, mentions: [author] }).catch(()=>{});
        console.log('🛡️ G4S AntiGcban: reopened group', u.id);
      } catch {}
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (let m of messages) {
      try {
      if (m.key.remoteJid === 'status@broadcast') {
        if (settings.autoviewstatus) await sock.readMessages([m.key]).catch(()=>{});
        if (settings.autoreact) await sock.sendMessage(m.key.remoteJid, { react: { text: '🔥', key: m.key } }).catch(()=>{});
        if (settings.antistatus && !m.key.fromMe) {
          try {
            const ownerJid = OWNER + '@s.whatsapp.net';
            const cap = m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || m.message?.conversation || m.message?.extendedTextMessage?.text || '';
            const sender = m.key.participant || m.key.remoteJid;
            if (m.message?.imageMessage) {
              const stream = await downloadContentFromMessage(m.message.imageMessage, 'image');
              let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
              await sock.sendMessage(ownerJid, { image: buf, caption: `👀 *STATUS from @${sender.split('@')[0]}*\n${cap}`, mentions: [sender] }).catch(()=>{});
            } else if (m.message?.videoMessage) {
              const stream = await downloadContentFromMessage(m.message.videoMessage, 'video');
              let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
              await sock.sendMessage(ownerJid, { video: buf, caption: `👀 *STATUS from @${sender.split('@')[0]}*\n${cap}`, mentions: [sender] }).catch(()=>{});
            } else if (cap) {
              await sock.sendMessage(ownerJid, { text: `👀 *STATUS from @${sender.split('@')[0]}*\n\n${cap}`, mentions: [sender] }).catch(()=>{});
            }
          } catch(e){ console.log('Antistatus error', e.message); }
        }
        continue;
      }
      if (!m.message) continue;
      const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || "";
      if (settings.antidelete && m.key.id) {
        try {
          let buf = null, mtype = null;
          if (m.message.imageMessage) { mtype = 'image'; try { const s = await downloadContentFromMessage(m.message.imageMessage, 'image'); let b = Buffer.from([]); for await (const c of s) b = Buffer.concat([b, c]); buf = b; } catch {} }
          if (m.message.videoMessage) { mtype = 'video'; try { const s = await downloadContentFromMessage(m.message.videoMessage, 'video'); let b = Buffer.from([]); for await (const c of s) b = Buffer.concat([b, c]); buf = b; } catch {} }
          global.msgCache.set(m.key.id, { text, sender: m.key.participant || m.key.remoteJid, chat: m.key.remoteJid, type: mtype, buffer: buf });
          if (global.msgCache.size > 100) { const k = global.msgCache.keys().next().value; global.msgCache.delete(k); }
          deletedCache.set(m.key.id, m);
          if (deletedCache.size > 1000) deletedCache.delete(deletedCache.keys().next().value);
        } catch {}
      }
      if (m.message?.protocolMessage?.type === 0 && settings.antidelete) {
        const original = deletedCache.get(m.message.protocolMessage.key.id);
        if (original) {
          const deleter = m.key.participant || m.key.remoteJid;
          const origText = original.message?.conversation || original.message?.extendedTextMessage?.text || original.message?.imageMessage?.caption || original.message?.videoMessage?.caption || '(media / no text)';
          await sock.sendMessage(m.key.remoteJid, { text: `🛡️ *ANTIDELETE | G4S*\n\n👀 @${deleter.split('@')[0]} deleted:\n\n${origText}\n\n📍 Richards Bay x G4S 👑`, mentions: [deleter] }).catch(()=>{});
        }
        continue;
      }
      if (settings.anticrash !== false && global.antiCrash !== false) {
        try {
          const mentions = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.length || 0;
          const captionLen = (m.message.imageMessage?.caption || m.message.videoMessage?.caption || '').length;
          const msgSize = JSON.stringify(m).length;
          if ((text || '').length > 50000) continue;
          if (captionLen > 20000) continue;
          if (mentions > 100) continue;
          if (msgSize > 200000) continue;
        } catch {}
      }
      if (m.key.fromMe && !text.startsWith(".")) continue;
      if (settings.autoread) await sock.readMessages([m.key]).catch(()=>{});
      if (settings.antibot && m.key.remoteJid.endsWith('@g.us') && m.key.id.startsWith('BAE5')) {
        await sock.groupParticipantsUpdate(m.key.remoteJid, [m.key.participant], 'remove').catch(()=>{});
      }

      const from = m.key.remoteJid;
      const senderId = m.key.participant || m.key.remoteJid;
      const ownerNumClean = String(OWNER).replace(/[^0-9]/g, '');
      const rawSender = m.key.participant || m.key.remoteJid || '';
      const senderNumClean = String(rawSender).split('@')[0].replace(/[^0-9]/g, '');
      const senderAltClean = String(m.key.participantAlt || '').split('@')[0].replace(/[^0-9]/g, '');
      const isOwner = m.key.fromMe || senderNumClean === ownerNumClean || senderAltClean === ownerNumClean || String(rawSender).includes(OWNER) || from.includes(OWNER) || senderNumClean.endsWith(ownerNumClean.slice(-9)) || senderAltClean.endsWith(ownerNumClean.slice(-9));
      const reply = (t) => { if (typeof t === 'string') return sock.sendMessage(from, { text: t }, { quoted: m }); return sock.sendMessage(from, t, { quoted: m }); };

      let isSudo = isOwner;
      try {
        let sList = [];
        try { sList = JSON.parse(fs.readFileSync(path.join(__dirname, 'sudo.json'), 'utf8')); } catch { sList = []; }
        if (!Array.isArray(sList)) sList = [];
        if (!sList.includes(OWNER)) { sList.unshift(OWNER); try { fs.writeFileSync(path.join(__dirname, 'sudo.json'), JSON.stringify(sList.slice(0,5), null, 2)); } catch {} }
        const sNum = String(rawSender).split('@')[0].replace(/[^0-9]/g, '');
        if (sList.includes(sNum) || sNum.endsWith(OWNER.slice(-9)) || sList.some(n => sNum.endsWith(String(n).slice(-9)))) isSudo = true;
        let md = { mode: 'public' };
        try { md = JSON.parse(fs.readFileSync(path.join(__dirname, 'mode.json'), 'utf8')); } catch {}
        if (md.mode === 'private' && !isOwner && !isSudo) {
          const low = (text || '').trim().toLowerCase();
          if (low !== '.menu' && low !== '.ping' && low !== '.owner' && low !== '.alive' && !low.startsWith('.menu ') && !low.startsWith('.ping ')) {
            continue;
          }
        }
      } catch {}

      const antistatusCmd = commands.get('antistatus');
      if (antistatusCmd?.check && from.endsWith('@g.us') && !isOwner && !text.startsWith('.')) {
        const handled = await antistatusCmd.check({ sock, from, m, sender: senderId, isGroup: true, isOwner, body: text, reply, PREFIX: '.' }).catch(()=>false);
        if (handled) continue;
      }

      if (settings.antilink && from.endsWith('@g.us') && !isOwner && /https?:\/\/|www\.|wa\.me|t\.me|chat\.whatsapp\.com|instagram\.com|tiktok\.com|facebook\.com|youtube\.com|youtu\.be/i.test(text)) {
        let botIsAdmin = false;
        try { const meta = await sock.groupMetadata(from); const bp = meta.participants.find(p => p.id === sock.user.id); botIsAdmin = bp?.admin === 'admin' || bp?.admin === 'superadmin'; } catch {}
        if (!botIsAdmin) { await reply('⚠️ Antilink is ON but I am NOT admin, so I cannot delete links. Make me admin bro 👑'); continue; }
        await sock.sendMessage(from, { delete: m.key }).catch(()=>{});
        const warnKey = `${from}-${senderId}`;
        const warns = (linkWarns.get(warnKey) || 0) + 1; linkWarns.set(warnKey, warns);
        if (settings.antilinkAction === 'kick' || warns >= 2) {
          linkWarns.delete(warnKey);
          await sock.sendMessage(from, { text: `🚨 @${senderId.split('@')[0]} sent link ${warns}x - KICKED! 🔗\n\nNo links in this group.`, mentions: [senderId] }).catch(()=>{});
          await sock.groupParticipantsUpdate(from, [senderId], 'remove').catch(()=>{});
        } else {
          await sock.sendMessage(from, { text: `⚠️ *ANTILINK WARNING 1/2* ⚠️\n\n@${senderId.split('@')[0]} Don't send links here!\nNext link = KICK 🔗\n\n📍 Richards Bay x G4S`, mentions: [senderId] }).catch(()=>{});
        }
        continue;
      }

      if (settings.antigcban && from.endsWith('@g.us') && !isOwner && !text.startsWith('.')) {
        let sAdmin = false, bAdmin = false;
        try { const meta = await sock.groupMetadata(from); const sp = meta.participants.find(p => p.id === senderId); sAdmin = sp?.admin === 'admin' || sp?.admin === 'superadmin'; const bp = meta.participants.find(p => p.id === sock.user.id); bAdmin = bp?.admin === 'admin' || bp?.admin === 'superadmin'; } catch {}
        if (!sAdmin && bAdmin) {
          const mentions = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.length || 0;
          const msgSize = JSON.stringify(m).length;
          const hasWeird = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]{10,}/.test(text);
          const emojiCount = (text.match(/[\u{1F000}-\u{1FAFF}]/gu) || []).length;
          let reason = null;
          if (text.length > 50000) reason = 'Too long text (crash attempt)';
          else if (mentions > 50) reason = `Mass mention (${mentions} people)`;
          else if (msgSize > 200000) reason = 'Oversized message (crash attempt)';
          else if (hasWeird) reason = 'Invisible crash characters';
          else if (emojiCount > 50) reason = 'Emoji spam / crash';
          if (reason) { await sock.sendMessage(from, { delete: m.key }).catch(()=>{}); await sock.sendMessage(from, { text: `🛡️ *ANTIGCBAN*\n\n@${senderId.split('@')[0]} REMOVED!\nReason: ${reason}`, mentions: [senderId] }).catch(()=>{}); await sock.groupParticipantsUpdate(from, [senderId], 'remove').catch(()=>{}); continue; }
        }
      }

      if (text.trim().toLowerCase() === '.myid') { await sock.sendMessage(from, { text: `Your ID:\nparticipant: ${m.key.participant || 'none'}\nparticipantAlt: ${m.key.participantAlt || 'none'}\nremoteJid: ${m.key.remoteJid}\nfromMe: ${m.key.fromMe}\nisOwner: ${isOwner}\npushName: ${m.pushName || 'none'}` }, { quoted: m }); continue; }
      let chatbotData = loadJson('chatbot.json', {});
      if (chatbotData[from] === true && !text.startsWith('.') && text && !m.key.fromMe) {
        try {
          let aiReply = null;
          try {
            const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Stanger KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + text)}?model=openai`, { timeout: 20000 });
            if (res.data && typeof res.data === 'string' && res.data.length > 1) aiReply = res.data;
          } catch(e){ console.log('Chatbot API 1 failed:', e.message); }
          if (!aiReply) {
            try {
              const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Stanger KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + text)}?model=mistral`, { timeout: 20000 });
              if (res.data && typeof res.data === 'string' && res.data.length > 1) aiReply = res.data;
            } catch(e){ console.log('Chatbot API 2 failed:', e.message); }
          }
          if (!aiReply) aiReply = "Sharp sharp, I heard you bro 😎 Say that again, my brain lagged a bit.";
          await sock.sendMessage(from, { text: aiReply }, { quoted: m });
        } catch(e){ console.log('Chatbot fatal:', e.message); }
        continue;
      }
      if (!text.startsWith('.')) continue;
      const args = text.slice(1).trim().split(' ');
      const cmd = args[0].toLowerCase();
      const arg = args[1]?.toLowerCase();
      try {
        const reactMap = { menu: '📜', ping: '🏓', alive: '✅', owner: '👑', vv: '👀', vv2: '👀', sticker: '🎨', play: '🎵', song: '🎵', tiktok: '🎬', ai: '🤖', gpt: '🤖', chatbot: '🤖', tagall: '📢', kick: '👢', anticrash: '🛡️', antilink: '🔗', antidelete: '🛡️', botimage: '🤖', botpic: '🤖', botimg: '🤖', heist: '🎭', bal: '💰', daily: '🎁', mode: '⚙️', repo: '💻', sc: '💻', antigcban: '🛡️', haul: '🚛', taxi: '🚕', slots: '🎰', antistatus: '📱' };
        await sock.sendMessage(from, { react: { text: reactMap[cmd] || '🔥', key: m.key } }).catch(()=>{});
      } catch {}
      if (cmd === 'mode') {
        if (!isOwner) { await reply("❌ Only owner can change mode 👑"); continue; }
        let md = loadJson('mode.json', { mode: 'public' });
        if (arg === 'private') { md.mode = 'private'; saveJson('mode.json', md); await reply("🔒 Mode: PRIVATE"); continue; }
        if (arg === 'public') { md.mode = 'public'; saveJson('mode.json', md); await reply("🌍 Mode: PUBLIC"); continue; }
        await reply(`Current mode: ${md.mode.toUpperCase()}\n\n.mode public - Everyone\n.mode private - Only owner`); continue;
      }
      if (cmd === 'ai' || cmd === 'gpt' || cmd === 'ask' || cmd === 'chat') {
        const prompt = args.slice(1).join(' ');
        if (!prompt) { await reply("Ask me something bro 😎\nExample: `.ai who is best in KZN?`"); continue; }
        await reply("🧠 Thinking...");
        try { const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Da Licco, funny cool SA bot from Stanger KZN, mix English + Zulu slang, short replies max 2 sentences. User: ' + prompt)}?model=openai`, { timeout: 30000 }); await reply(res.data); } catch { await reply("❌ Brain lag, try again"); }
        continue;
      }
      if (cmd === 'heist' || cmd === 'rob' || cmd === 'steal') {
        let eco = loadJson('economy.json', {}); let cool = loadJson('heist-cooldown.json', {});
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        const now = Date.now(); const last = cool[senderId] || 0; const wait = 5*60*1000;
        if (now - last < wait) { await reply(`⏳ Wait ${Math.ceil((wait - (now - last))/60000)} min(s) before you rob again.`); continue; }
        cool[senderId] = now; saveJson('heist-cooldown.json', cool);
        const success = Math.random() < 0.45;
        const places = ['Richards Bay','FNB Bank','Spar','Casino','Shoprite',"Da Licco's House","Olwethu's Haulage"];
        const place = places[Math.floor(Math.random()*places.length)];
        if (success) { const won = Math.floor(Math.random()*4500)+500; eco[senderId].coins += won; saveJson('economy.json', eco); await reply(`🎭 *HEIST SUCCESS!*\nYou robbed ${place} 🚕💨\n💰 Stolen: R${won}\n💼 Balance: R${eco[senderId].coins}`); }
        else { const lost = Math.floor(Math.random()*800)+200; eco[senderId].coins = Math.max(0, eco[senderId].coins - lost); saveJson('economy.json', eco); await reply(`🚨 *CAUGHT!* 🚨\nSAPS caught you at ${place}! Paid R${lost} bail.\n💼 Balance: R${eco[senderId].coins}`); }
        continue;
      }
      if (cmd === 'balance' || cmd === 'bal' || cmd === 'coins' || cmd === 'money') {
        let eco = loadJson('economy.json', {}); const user = eco[senderId] || { coins: 1000 };
        await reply(`💰 *YOUR BALANCE*\n💵 Coins: R${user.coins}\nUse .heist / .daily`); continue;
      }
      if (cmd === 'daily') {
        let eco = loadJson('economy.json', {}); let daily = loadJson('daily.json', {}); const now = Date.now(); const last = daily[senderId] || 0;
        if (now - last < 24*60*60*1000) { await reply("❌ Already claimed today!"); continue; }
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        eco[senderId].coins += 1000; daily[senderId] = now; saveJson('economy.json', eco); saveJson('daily.json', daily);
        await reply(`🎁 *DAILY REWARD!*\n+ R1000\n💼 Balance: R${eco[senderId].coins}`); continue;
      }
      if (cmd === 'haul') {
        let eco = loadJson('economy.json', {}); let cool = loadJson('haul-cooldown.json', {});
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        const now = Date.now(); const last = cool[senderId] || 0; const wait = 3*60*1000;
        if (now - last < wait) { await reply(`⏳ Truck still loading bro. Wait ${Math.ceil((wait - (now - last))/60000)} min before next haul.`); continue; }
        cool[senderId] = now; saveJson('haul-cooldown.json', cool);
        const routes = ["Olwethu's Haulage → Richards Bay","Richards Bay → Stanger","Stanger → Durban","Olwethu's Haulage → Richards Bay CBD","Richards Bay → Empangeni"];
        const route = routes[Math.floor(Math.random()*routes.length)];
        const fail = Math.random() < 0.25;
        if (fail) {
          const lost = Math.floor(Math.random()*500)+200;
          eco[senderId].coins = Math.max(0, eco[senderId].coins - lost);
          saveJson('economy.json', eco);
          await reply(`🚛 *HAUL FAILED!*\nRoute: ${route}\n💥 Truck broke down! Paid R${lost} for repairs.\n💼 Balance: R${eco[senderId].coins}`);
        } else {
          const won = Math.floor(Math.random()*2500)+500;
          eco[senderId].coins += won; saveJson('economy.json', eco);
          await reply(`🚛 *HAUL SUCCESS! G4S LOGISTICS*\nRoute: ${route}\n📦 Load delivered clean.\n💰 Earned: R${won}\n💼 Balance: R${eco[senderId].coins}`);
        }
        continue;
      }
      if (cmd === 'taxi') {
        let eco = loadJson('economy.json', {}); let cool = loadJson('taxi-cooldown.json', {});
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        const now = Date.now(); const last = cool[senderId] || 0; const wait = 2*60*1000;
        if (now - last < wait) { await reply(`⏳ Taxi still on trip. Wait ${Math.ceil((wait - (now - last))/60000)} min.`); continue; }
        cool[senderId] = now; saveJson('taxi-cooldown.json', cool);
        const trips = ["Stanger → Richards Bay", "Richards Bay → Stanger", "Stanger Rank → Beach", "KwaDukuza → Stanger"];
        const trip = trips[Math.floor(Math.random()*trips.length)];
        const roadblock = Math.random() < 0.3;
        if (roadblock) {
          const fine = Math.floor(Math.random()*400)+100;
          eco[senderId].coins = Math.max(0, eco[senderId].coins - fine);
          saveJson('economy.json', eco);
          await reply(`🚕 *TAXI ROADBLOCK!*\nTrip: ${trip}\n🚨 SAPS stopped you! Fine: R${fine}\n💼 Balance: R${eco[senderId].coins}`);
        } else {
          const won = Math.floor(Math.random()*1200)+300;
          eco[senderId].coins += won; saveJson('economy.json', eco);
          await reply(`🚕 *TAXI TRIP DONE!*\nTrip: ${trip}\n👥 Passengers dropped, no drama.\n💰 Earned: R${won}\n💼 Balance: R${eco[senderId].coins}`);
        }
        continue;
      }
      if (cmd === 'slots' || cmd === 'slot') {
        let eco = loadJson('economy.json', {});
        if (!eco[senderId]) eco[senderId] = { coins: 1000 };
        let bet = parseInt(args[1]) || 100;
        if (args[1]?.toLowerCase() === 'all') bet = eco[senderId].coins;
        if (bet <= 0) { await reply('Bet must be more than 0. Example: `.slots 100`'); continue; }
        if (bet > eco[senderId].coins) { await reply(`❌ You only have R${eco[senderId].coins}. Bet less.`); continue; }
        const symbols = ['🍒','🍋','🔔','💎','7️⃣','🚛','👑'];
        const a = symbols[Math.floor(Math.random()*symbols.length)];
        const b = symbols[Math.floor(Math.random()*symbols.length)];
        const c = symbols[Math.floor(Math.random()*symbols.length)];
        const line = `${a} | ${b} | ${c}`;
        if (a === b && b === c) {
          const won = bet * 5;
          eco[senderId].coins += won; saveJson('economy.json', eco);
          await reply(`🎰 *G4S SLOTS - JACKPOT!*\n\n${line}\n\n💰 Bet: R${bet}\n🏆 Won: R${won}\n💼 Balance: R${eco[senderId].coins}`);
        } else if (a === b || b === c || a === c) {
          const won = bet * 2;
          eco[senderId].coins += won; saveJson('economy.json', eco);
          await reply(`🎰 *G4S SLOTS - SMALL WIN!*\n\n${line}\n\n💰 Bet: R${bet}\n✅ Won: R${won}\n💼 Balance: R${eco[senderId].coins}`);
        } else {
          eco[senderId].coins -= bet; saveJson('economy.json', eco);
          await reply(`🎰 *G4S SLOTS - LOST!*\n\n${line}\n\n💰 Bet: R${bet}\n❌ Lost: R${bet}\n💼 Balance: R${eco[senderId].coins}`);
        }
        continue;
      }
      // ===== KING MOVE: TYPO CORRECTION =====
      const knownInIndex = ['menu','ping','alive','uptime','repo','sc','script','source','owner','botimage','botpic','botimg','antilink','antidelete','autoviewstatus','autoreact','antibot','autoread','alwaysonline','anticrash','antigcban','resetwarn','unwarn','delstatus','tagall','kick','sticker','google','search','g','imagine','draw','img','fb','facebook','ig','insta','instagram','tt','tiktok','ephoto','ephoto1','mode','ai','gpt','ask','chat','heist','rob','steal','balance','bal','coins','money','daily','haul','taxi','slots','slot','myid'];
      if (!commands.has(cmd) && !knownInIndex.includes(cmd)) {
        const allCmds = [...new Set([...commands.keys(), ...knownInIndex])];
        function lev(a, b) {
          const m = a.length, n = b.length;
          const d = Array.from({length: m+1}, (_, i) => [i]);
          for (let j=0;j<=n;j++) d[0][j]=j;
          for (let i=1;i<=m;i++) for (let j=1;j<=n;j++) d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1] + (a[i-1]===b[j-1]?0:1));
          return d[m][n];
        }
        let best = null, bestScore = 999;
        for (const c of allCmds) {
          const s = lev(cmd, c);
          if (s < bestScore) { bestScore = s; best = c; }
        }
        if (best && bestScore <= 2) {
          await reply(`❌ *Command Not Found*\n\nYou typed: *.${cmd}*\nDid you mean *${best}*?\n\nTry *.${best}* or *.menu* for all commands.\n\n> _Powered by Da Licco x G4S_`);
        } else {
          await reply(`❌ *Command Not Found*\n\nYou typed: *.${cmd}*\n\nType *.menu* to see all commands.\n\n> _Powered by Da Licco x G4S_`);
        }
        continue;
      }
      // ===== END KING MOVE =====
      const plugin = commands.get(cmd);
      if (plugin) {
        try { await plugin.execute({ sock, from, m, reply, args, arg, command: cmd, body: text, OWNER, isOwner, isSudo, downloadContentFromMessage, commands, MENU, settings }); } catch(e){ console.log('Plugin error', cmd, e.message); await reply('Error: ' + e.message).catch(()=>{}); }
        continue;
      }
      if (cmd === 'menu') { try { const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH); await sock.sendMessage(from, { image: imgBuffer, caption: MENU }, { quoted: m }); } catch { await reply(MENU); } continue; }
      if (cmd === 'ping') {
        const start = Date.now(); const sent = await sock.sendMessage(from, { text: '*𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 𝙏𝙚𝙨𝙩𝙞𝙣𝙜 𝙎𝙥𝙚𝙚𝙙...* 💨' }, { quoted: m }); const latency = Date.now() - start;
        await sock.sendMessage(from, { text: `*𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 ${latency}ms 💨*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴅᴀ-ʟɪᴄᴄᴏ 👑`, edit: sent.key }).catch(async () => { await reply(`*𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 ${latency}ms 💨*`); }); continue;
      }
      if (cmd === 'uptime') {
        const sec = Math.floor(process.uptime()); const d = Math.floor(sec/86400); const h = Math.floor((sec%86400)/3600); const mi = Math.floor((sec%3600)/60); const s = sec%60;
        const start = Date.now(); const sent = await sock.sendMessage(from, { text: '*𝘾𝙝𝙚𝙘𝙠𝙞𝙣𝙜 𝙐𝙥𝙩𝙞𝙢𝙚...* ⏱️' }, { quoted: m }); const latency = Date.now()-start;
        const upText = `*╭─ ⏱️ 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊-𝙈𝘿 𝙐𝙋𝙏𝙄𝙈𝙀 ─╮*\n*│ ⏰ 𝙍𝙪𝙣𝙣𝙞𝙣𝙜: ${d}d ${h}h ${mi}m ${s}s*\n*│ ⚡ 𝙎𝙥𝙚𝙚𝙙: ${latency}ms*\n*╰────────────────╯*`;
        await sock.sendMessage(from, { text: upText, edit: sent.key }).catch(async () => { await reply(upText); }); continue;
      }
      if (cmd === 'alive') {
        const start = Date.now(); const sent = await sock.sendMessage(from, { text: '*𝘾𝙝𝙚𝙘𝙠𝙞𝙣𝙜 𝙞𝙛 𝙄’𝙢 𝘼𝙡𝙞𝙫𝙚...* 👀' }, { quoted: m }); const latency = Date.now()-start;
        const sec = Math.floor(process.uptime()); const h = Math.floor(sec/3600); const mi = Math.floor((sec%3600)/60); const s = sec%60;
        let md = loadJson('mode.json', { mode: 'public' });
        const aliveText = `*🤖 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊 𝙈𝘿 | G4S*\n\n*✅ 𝙄’𝙢 𝘼𝙡𝙞𝙫𝙚!*\n*⚡ 𝙎𝙥𝙚𝙚𝙙: ${latency}ms*\n*⏱️ 𝙐𝙥𝙩𝙞𝙢𝙚: ${h}h ${mi}m ${s}s*\n*⚙️ 𝙈𝙤𝙙𝙚: ${md.mode.toUpperCase()}*\n*🛡️ Anti-Gcban: ${settings.antigcban ? 'ON ✅' : 'OFF ❌'}*\n*👑 𝙊𝙬𝙣𝙚𝙧: 𝘿𝙖 𝙇𝙞𝙘𝙘𝙤 𝙎𝙖𝙠𝙝𝙞𝙡𝙚*`;
        await sock.sendMessage(from, { text: aliveText, edit: sent.key }).catch(async () => { await reply(aliveText); }); continue;
      }
      if (cmd === 'repo' || cmd === 'sc' || cmd === 'script' || cmd === 'source') {
        const repoText = `*💻 𝘿𝘼-𝙇𝙄𝘾𝘾𝙊 𝙈𝘿 | G4S*\n\n*🔗 https://github.com/DaliccoSakhile09/Da-Licco-MD*\n*👑 𝙊𝙬𝙣𝙚𝙧: 𝘿𝙖 𝙇𝙞𝙘𝙘𝙤 𝙎𝙖𝙠𝙝𝙞𝙡𝙚*`;
        try { const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH); await sock.sendMessage(from, { image: imgBuffer, caption: repoText }, { quoted: m }); } catch { await reply(repoText); } continue;
      }
      if (cmd === 'owner') { await reply('👑 *OWNER INFO*\n\n👤 Name: Da Licco Sakhile\n🆔 Tag: dalicco_sakhile1\n🛡️ Squad: G4S\n📱 Number: +27786436908\n🔗 https://wa.me/27786436908'); continue; }
      if (cmd === 'botimage' || cmd === 'botpic' || cmd === 'botimg') {
        try { const imgBuffer = fs.readFileSync(BOT_IMAGE_PATH); await sock.sendMessage(from, { image: imgBuffer, caption: `🤖 *DA-LICCO MD | G4S*\n\n👑 Owner: Da Licco Sakhile\n📱 +27786436908` }, { quoted: m }); } catch(e){ await reply('Botimage failed: ' + e.message); } continue;
      }
      if (cmd === 'antilink') { settings.antilink = arg === 'on' || arg === 'warn' || arg === 'kick'; if (arg === 'kick') settings.antilinkAction = 'kick'; else if (settings.antilink) settings.antilinkAction = 'warn'; saveSettingsFile(); await reply(`Antilink ${settings.antilink ? 'ON ✅ (' + settings.antilinkAction + ')' : 'OFF ❌'}`); continue; }
      if (cmd === 'antidelete') { settings.antidelete = arg === 'on'; saveSettingsFile(); await reply(`Antidelete ${settings.antidelete ? 'ON ✅' : 'OFF ❌'}\nDeleted messages will be sent to you (owner) in DM.`); continue; }
      if (cmd === 'autoviewstatus') { settings.autoviewstatus = arg === 'on'; saveSettingsFile(); await reply(`AutoViewStatus ${settings.autoviewstatus ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'autoreact') { settings.autoreact = arg === 'on'; saveSettingsFile(); await reply(`AutoReact ${settings.autoreact ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'antibot') { settings.antibot = arg === 'on'; saveSettingsFile(); await reply(`Antibot ${settings.antibot ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'autoread') { settings.autoread = arg === 'on'; saveSettingsFile(); await reply(`AutoRead ${settings.autoread ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'alwaysonline') { settings.alwaysonline = arg === 'on'; saveSettingsFile(); await reply(`AlwaysOnline ${settings.alwaysonline ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'anticrash') { settings.anticrash = arg !== 'off'; global.antiCrash = settings.anticrash; saveSettingsFile(); await reply(`🛡️ Anti-Crash ${settings.anticrash ? 'ON ✅' : 'OFF ❌'}`); continue; }
      if (cmd === 'antigcban') { if (!isOwner) { await reply("❌ Only owner 👑"); continue; } settings.antigcban = arg !== 'off'; saveSettingsFile(); await reply(`🛡️ G4S Anti-Gcban ${settings.antigcban ? 'ON ✅' : 'OFF ❌'}\nIf an admin mass-kicks 2+ people in 10s, bot will demote + kick them.`); continue; }
      if (cmd === 'resetwarn' || cmd === 'unwarn') { if (!isOwner) { await reply('❌ Owner only'); continue; } const target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0]; if (!target) { await reply('Tag someone to reset warn\nExample: `.resetwarn @user`'); continue; } linkWarns.delete(`${from}-${target}`); await reply(`✅ Warn cleared for @${target.split('@')[0]}`); continue; }
      if (cmd === 'delstatus') { await sock.sendMessage('status@broadcast', { delete: m.key }).catch(()=>{}); await reply('Status deleted ✅'); continue; }
      if (cmd === 'tagall' && from.endsWith('@g.us')) { const meta = await sock.groupMetadata(from); const mentions = meta.participants.map(p=>p.id); await sock.sendMessage(from, { text: '📢 *TAG ALL*\n' + mentions.map(x=>'@'+x.split('@')[0]).join('\n'), mentions }); continue; }
      if (cmd === 'kick' && from.endsWith('@g.us')) { let target = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || m.message.extendedTextMessage?.contextInfo?.participant; if (target) await sock.groupParticipantsUpdate(from, [target], 'remove'); continue; }
      if (cmd === 'sticker') {
        try {
          const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage; const direct = m.message.imageMessage; const img = quoted || direct;
          if (!img) await reply('Send / reply to an image with .sticker');
          else { const stream = await downloadContentFromMessage(img, 'image'); let buffer = Buffer.from([]); for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]); await sock.sendMessage(from, { sticker: buffer }, { quoted: m }); }
        } catch(e){ await reply('Sticker failed: ' + e.message); } continue;
      }
      if (cmd === 'google' || cmd === 'search' || cmd === 'g') {
        const query = args.slice(1).join(' ');
        if (!query) { await reply('🔍 What should I search?\nExample: `.google Da Licco`'); continue; }
        try {
          let answer = null;
          try { const ddg = await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`, { timeout: 15000 }); if (ddg.data?.AbstractText) answer = ddg.data.AbstractText; if (!answer && ddg.data?.RelatedTopics?.[0]?.Text) answer = ddg.data.RelatedTopics[0].Text; } catch(e){}
          if (!answer) { try { const wiki = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, { timeout: 15000 }); if (wiki.data?.extract) answer = wiki.data.extract; } catch(e){} }
          if (!answer) { try { const ai = await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Answer search query briefly 2-3 sentences, SA style: ' + query)}?model=mistral`, { timeout: 20000 }); if (ai.data && typeof ai.data === 'string') answer = ai.data; } catch(e){} }
          if (!answer) { await reply('❌ Google found nothing, try different words.'); continue; }
          await reply(`🔍 *GOOGLE | G4S*\n\n*Query:* ${query}\n\n${answer.slice(0,1500)}\n\n> Da Licco x G4S 👑`);
        } catch(e){ await reply('❌ Google busy, try again.'); }
        continue;
      }
      if (cmd === 'imagine' || cmd === 'draw' || cmd === 'img') {
        const prompt = args.slice(1).join(' ');
        if (!prompt) { await reply('🎨 What should I draw?\nExample: `.imagine a lion in Richards Bay`'); continue; }
        try { const seed = Math.floor(Math.random()*9999999); const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt + ', high quality, detailed, vibrant')}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true`; const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000 }); await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `🎨 *IMAGINE | G4S*\nPrompt: ${prompt}\n\n> Da Licco x G4S 👑` }, { quoted: m }); } catch(e){ await reply('❌ Drawing failed, Pollinations busy. Try again in 10 sec.'); }
        continue;
      }
      if (cmd === 'fb' || cmd === 'facebook') {
        const url = args[1]; if (!url) { await reply('📥 Send FB link\nExample: `.fb https://facebook.com/...`'); continue; }
        try { const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/fbdl?url=${encodeURIComponent(url)}`, { timeout: 60000 }); const video = res.data?.result?.video || res.data?.video || res.data?.download; if (video) await sock.sendMessage(from, { video: { url: video }, caption: '📥 *FB | G4S*\n> Da Licco 👑' }, { quoted: m }); else await reply('❌ FB failed, try again. Link must be public.'); } catch(e){ await reply('❌ FB failed, Adeel is sleeping. Try again.'); }
        continue;
      }
      if (cmd === 'ig' || cmd === 'insta' || cmd === 'instagram') {
        const url = args[1]; if (!url) { await reply('📥 Send IG link\nExample: `.ig https://instagram.com/...`'); continue; }
        try { const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/igdl?url=${encodeURIComponent(url)}`, { timeout: 60000 }); const video = res.data?.result?.video || res.data?.result?.url || res.data?.video; if (video) await sock.sendMessage(from, { video: { url: video }, caption: '📥 *IG | G4S*\n> Da Licco 👑' }, { quoted: m }); else await reply('❌ IG failed, try again. Link must be public.'); } catch(e){ await reply('❌ IG failed, Adeel is sleeping. Try again.'); }
        continue;
      }
      if (cmd === 'tt' || cmd === 'tiktok') {
        const url = args[1]; if (!url) { await reply('📥 Send TikTok link\nExample: `.tt https://tiktok.com/...`'); continue; }
        try { const res = await axios.get(`https://adeel-xtech-api.onrender.com/api/tiktok?url=${encodeURIComponent(url)}`, { timeout: 60000 }); const video = res.data?.result?.video || res.data?.video; if (video) await sock.sendMessage(from, { video: { url: video }, caption: '📥 *TT | G4S*\n> Da Licco 👑' }, { quoted: m }); else await reply('❌ TT failed, try again.'); } catch(e){ await reply('❌ TT failed, try again.'); }
        continue;
      }
      if (cmd === 'ephoto' || cmd === 'ephoto1') {
        const text2 = args.slice(1).join(' '); if (!text2) { await reply('✨ Type text\nExample: `.ephoto Da Licco`'); continue; }
        try { const url = `https://image.pollinations.ai/prompt/${encodeURIComponent('neon glowing text "' + text2 + '" on black background, stylish, Richards Bay style')}?width=1024&height=512&model=flux&nologo=true`; const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000 }); await sock.sendMessage(from, { image: Buffer.from(res.data), caption: `✨ *EPHOTO | G4S*\n> Da Licco 👑` }, { quoted: m }); } catch(e){ await reply('❌ Ephoto failed, try again.'); }
        continue;
      }

      } catch (err) { console.log('Message handler error:', err.message); }
    }
  });

  sessions.set(number, sock);
  return sock;
}

function waitForSocketReady(sock, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    if (sock.ws && sock.ws.readyState === 1) return resolve(true);
    const timer = setTimeout(() => {
      sock.ev.off('connection.update', onUpdate);
      reject(new Error('Socket did not open in time - Render is still waking up, try again'));
    }, timeoutMs);
    const onUpdate = (u) => {
      if (u.connection === 'open' || u.connection === 'connecting' || u.qr) {
        clearTimeout(timer);
        sock.ev.off('connection.update', onUpdate);
        resolve(true);
      }
    };
    sock.ev.on('connection.update', onUpdate);
  });
}

app.post('/pair', async (req, res) => {
  try {
    let { number } = req.body;
    number = String(number).replace(/[^0-9]/g, '');
    if (!number) return res.json({ error: 'Enter number' });
    let sock = sessions.get(number);
    if (sock && (!sock.ws || sock.ws.readyState === 3)) {
      sessions.delete(number);
      sock = null;
    }
    if (!sock) sock = await startBot(number);
    const isReallyOnline = sock.ws && sock.ws.readyState === 1 && sock.user?.id;
    if (sock.authState.creds.registered && isReallyOnline) {
      return res.json({ success: 'Already linked' });
    }
    if (sock.authState.creds.registered && !isReallyOnline) {
      console.log(`⚠️ ${number} registered=true but NOT online (ws=${sock.ws?.readyState}) - stuck session, will try pairing code anyway. Use /clear/${number} if this fails.`);
    }
    try {
      await waitForSocketReady(sock);
      await new Promise(r => setTimeout(r, 2000));
      const code = await sock.requestPairingCode(number);
      console.log(`Pair code for ${number}: ${code}`);
      return res.json({ code });
    } catch (e) {
      console.log("PAIR ERROR:", e.message);
      if (!sock.ws || sock.ws.readyState === 3) sessions.delete(number);
      return res.json({ error: e.message + ' | Tap CLEAR & RE-PAIR then try again' });
    }
  } catch (e) {
    console.log("PAIR FATAL:", e.message);
    return res.json({ error: e.message || 'Server error' });
  }
});

app.get('/clear/:number', async (req, res) => {
  try {
    let number = String(req.params.number).replace(/[^0-9]/g, '');
    const sock = sessions.get(number);
    if (sock) { try { sock.ws?.close(); } catch {} sessions.delete(number); }
    await fs.remove(path.join(__dirname, 'sessions', number)).catch(()=>{});
    return res.send('✅ Session cleared for ' + number + ' - Other sessions NOT touched. Now pair again');
  } catch(e){ return res.send('Error: ' + e.message); }
});

app.get('/sessions', async (req, res) => {
  try {
    const list = [...sessions.keys()].map(n => ({ number: n, ws: sessions.get(n)?.ws?.readyState, user: sessions.get(n)?.user?.id || null, registered: sessions.get(n)?.authState?.creds?.registered || false }));
    return res.json({ count: list.length, sessions: list });
  } catch(e){ return res.json({ error: e.message }); }
});

app.post('/clear', async (req, res) => {
  try {
    let { number } = req.body; number = String(number).replace(/[^0-9]/g, '');
    const sock = sessions.get(number);
    if (sock) { try { sock.ws?.close(); } catch {} sessions.delete(number); }
    await fs.remove(path.join(__dirname, 'sessions', number)).catch(()=>{});
    return res.json({ success: 'Session cleared, now pair again' });
  } catch(e){ return res.json({ error: e.message }); }
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Da-licco MD | G4S running on ${PORT}`));

async function autoStartAll() {
  const sessionsDir = path.join(__dirname, 'sessions');
  await fs.ensureDir(sessionsDir);
  let folders = fs.readdirSync(sessionsDir).filter(f => { try { return fs.statSync(path.join(sessionsDir, f)).isDirectory(); } catch { return false; } });
  folders = folders.filter(num => {
    if (!fs.existsSync(path.join(sessionsDir, num, 'creds.json'))) return false;
    return true;
  });
  console.log(`🔄 Auto-starting ${folders.length} session(s):`, folders);
  for (const num of folders) { try { await startBot(num); await new Promise(r => setTimeout(r, 1000)); } catch(e){ console.log(`❌ Failed ${num}:`, e.message); } }
}
autoStartAll();
