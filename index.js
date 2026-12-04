const express = require('express');
const fs = require('fs-extra');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion, downloadContentFromMessage } = require('@whiskeysockets/baileys');

const app = express();
app.use(express.json());
app.use(express.static('public'));
const PORT = process.env.PORT || 3000;

const OWNER = process.env.OWNER_NUMBER || "27786436908";
const sessions = new Map();
let settings = { antilink: false, antidelete: false, antistatus: false, autoviewstatus: false, autoreact: false, antibot: false, autoread: false };

// --- PLUGINS LOADER ---
const commands = new Map();
const cmdDir = path.join(__dirname, 'commands');
if (fs.existsSync(cmdDir)) {
  for (const file of fs.readdirSync(cmdDir).filter(f => f.endsWith('.js'))) {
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
} else {
  console.log('⚠️ No commands folder found!');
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

*╭─❍═══ ⃟ ⃟ ⃟   ANIME    ⃟ ⃟ ⃟══⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┇*✾┋. *_kiss_*  *_hug_*  *_pat_*
*┇*✾┋. *_neko_*  *_waifu_*  *_smile_*
*┇*✾┋. *_slap_*  *_cry_*  *_wink_*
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
*┇*✾┋. *_menu_*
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
    browser: Browsers.ubuntu('Chrome'),
    printQRInTerminal: false,
    syncFullHistory: false,
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
  });

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'open') console.log(`✅ ${number} ONLINE`);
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

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (let m of messages) {
      if (m.key.remoteJid === 'status@broadcast') {
        if (settings.autoviewstatus) await sock.readMessages([m.key]).catch(()=>{});
        if (settings.autoreact) await sock.sendMessage(m.key.remoteJid, { react: { text: '🔥', key: m.key } }).catch(()=>{});
        continue;
      }
      if (!m.message || m.key.fromMe) continue;
      const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || "";
      if (settings.antibot && m.key.remoteJid.endsWith('@g.us') && m.key.id.startsWith('BAE5')) {
        await sock.groupParticipantsUpdate(m.key.remoteJid, [m.key.participant], 'remove').catch(()=>{});
      }
      if (settings.antilink && m.key.remoteJid.endsWith('@g.us') && /https?:\/\/|wa\\.me|t\\.me/.test(text)) {
        await sock.sendMessage(m.key.remoteJid, { delete: m.key }).catch(()=>{});
        continue;
      }
      if (!text.startsWith('.')) continue;
      const args = text.slice(1).trim().split(' ');
      const cmd = args[0].toLowerCase();
      const arg = args[1]?.toLowerCase();
      const from = m.key.remoteJid;
      const isOwner = m.key.participant?.includes(OWNER) || m.key.remoteJid.includes(OWNER) || from.includes(OWNER);
      const reply = (t) => {
        if (typeof t === 'string') return sock.sendMessage(from, { text: t }, { quoted: m });
        return sock.sendMessage(from, t, { quoted: m });
      };

      // --- CHECK PLUGINS FIRST ---
      const plugin = commands.get(cmd);
      if (plugin) {
        try {
          await plugin.execute({ sock, from, m, reply, args, arg, command: cmd, body: text, OWNER, isOwner, downloadContentFromMessage, commands, MENU, settings });
        } catch(e){ console.log('Plugin error', cmd, e.message); await reply('Error: ' + e.message).catch(()=>{}); }
        continue;
      }

      // --- OLD BUILT-IN COMMANDS (fallback) ---
      if (cmd === 'menu') await reply(MENU);
      if (cmd === 'ping') await reply('🏓 Pong! Da-licco MD is online');
      if (cmd === 'alive') await reply('✅ Da-licco MD Alive | Da licco Sakhile');
      if (cmd === 'uptime') await reply(`⏱️ Uptime: ${Math.floor(process.uptime()/60)} mins`);
      if (cmd === 'owner') await reply('Owner: dalicco_sakhile1 👑\nDev: Da licco Sakhile');
      if (cmd === 'antilink') { settings.antilink = arg === 'on'; await reply(`Antilink ${settings.antilink ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'antidelete') { settings.antidelete = arg === 'on'; await reply(`Antidelete ${settings.antidelete ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'antistatus') { settings.antistatus = arg === 'on'; await reply(`Antistatus ${settings.antistatus ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'autoviewstatus') { settings.autoviewstatus = arg === 'on'; await reply(`AutoViewStatus ${settings.autoviewstatus ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'autoreact') { settings.autoreact = arg === 'on'; await reply(`AutoReact ${settings.autoreact ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'antibot') { settings.antibot = arg === 'on'; await reply(`Antibot ${settings.antibot ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'autoread') { settings.autoread = arg === 'on'; await reply(`AutoRead ${settings.autoread ? 'ON ✅' : 'OFF ❌'}`); }
      if (cmd === 'delstatus') { await sock.sendMessage('status@broadcast', { delete: m.key }).catch(()=>{}); await reply('Status deleted ✅'); }
      if (cmd === 'vv' || cmd === 'vv2') {
        let q = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
        if (q?.viewOnceMessageV2 || q?.viewOnceMessage) await reply('View Once opened — check forwarded media (vv needs quoted view-once)');
        else await reply('Reply to a View Once photo/video with .vv');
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
          else {
            const stream = await downloadContentFromMessage(img, 'image');
            let buffer = Buffer.from([]);
            for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
            await sock.sendMessage(from, { sticker: buffer }, { quoted: m });
          }
        } catch(e){ await reply('Sticker failed: ' + e.message); }
      }
    }
  });

  sessions.set(number, sock);
  return sock;
}

function waitForSocketReady(sock, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    if (sock.ws && sock.ws.readyState === 1) return resolve(true);
    const timer = setTimeout(() => {
      sock.ev.off('connection.update', onUpdate);
      reject(new Error('Socket did not open in time - Render is still waking up, try again'));
    }, timeoutMs);
    const onUpdate = (u) => {
      if (u.connection === 'connecting' || u.qr) {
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

    if (sock.authState.creds.registered) {
      return res.json({ success: 'Already linked' });
    }

    try {
      await waitForSocketReady(sock);
      await new Promise(r => setTimeout(r, 1000));
      const code = await sock.requestPairingCode(number);
      console.log(`Pair code for ${number}: ${code}`);
      return res.json({ code });
    } catch (e) {
      console.log("PAIR ERROR:", e.message);
      if (!sock.ws || sock.ws.readyState === 3) sessions.delete(number);
      return res.json({ error: e.message });
    }
  } catch (e) {
    console.log("PAIR FATAL:", e.message);
    return res.json({ error: e.message || 'Server error' });
  }
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Da-licco MD running on ${PORT}`));

// ✅ AUTO-START ALL PAIRED NUMBERS, NOT JUST OWNER
async function autoStartAll() {
  const sessionsDir = path.join(__dirname, 'sessions');
  await fs.ensureDir(sessionsDir);
  const folders = fs.readdirSync(sessionsDir).filter(f => {
    try { return fs.statSync(path.join(sessionsDir, f)).isDirectory(); } catch { return false; }
  });
  if (!folders.includes(OWNER)) folders.unshift(OWNER);
  console.log(`🔄 Auto-starting ${folders.length} session(s):`, folders);
  for (const num of folders) {
    try {
      await startBot(num);
      console.log(`✅ Started: ${num}`);
      await new Promise(r => setTimeout(r, 1000));
    } catch (e) {
      console.log(`❌ Failed to start ${num}:`, e.message);
    }
  }
}
autoStartAll(); 
