const express = require('express');
const fs = require('fs-extra');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');

const app = express();
app.use(express.json());
app.use(express.static('public'));
const PORT = process.env.PORT || 3000;

const OWNER = process.env.OWNER_NUMBER || "27786436908";
const sessions = new Map();

// ===== START BOT - MULTI SESSION =====
async function startBot(number) {
  if (sessions.has(number)) return sessions.get(number);

  const sessionPath = path.join(__dirname, 'sessions', number);
  await fs.ensureDir(sessionPath);
  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);

  // LATEST WA VERSION - SO WHATSAPP ACCEPTS CODE
  let version;
  try {
    const v = await fetchLatestBaileysVersion();
    version = v.version;
    console.log(`[${number}] Using WA version: ${version.join('.')}`);
  } catch (e) {
    console.log(`[${number}] Could not fetch WA version, using default`);
    version = undefined;
  }

  const sock = makeWASocket({
    auth: state,
    version,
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
    console.log(`[${number}] Connection: ${connection}`);

    if (connection === 'open') {
      console.log(`✅ ${number} ONLINE`);
      // Send connected msg to BOT SELF ONLY
      setTimeout(async () => {
        try {
          const rawId = sock.user?.id || '';
          const botNumber = rawId.split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
          const selfJid = botNumber + '@s.whatsapp.net';
          const caption = `✅ *DA-LICCO MD CONNECTED*\n\n👑 Owner: Da Licco Sakhile\n🤖 Bot: +${number}\n🕒 ${new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' })}\n\nType *.menu* to see commands.\n> Powered by Da Licco x G4S 👑`;
          await sock.sendMessage(selfJid, { text: caption }).catch(e => console.log('Connect msg failed:', e.message));
        } catch (e) { console.log('Connect msg error:', e.message); }
      }, 5000);
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const isLoggedOut = statusCode === DisconnectReason.loggedOut;
      const isRegistered = sock.authState.creds.registered;

      if (isLoggedOut) {
        console.log(`❌ ${number} LOGGED OUT - clearing session`);
        sessions.delete(number);
        fs.remove(sessionPath).catch(() => {});
        return;
      }
      if (isRegistered) {
        console.log(`🔄 ${number} disconnected, reconnecting in 3s...`);
        sessions.delete(number);
        setTimeout(() => startBot(number), 3000);
      } else {
        console.log(`⏳ ${number} not linked yet, keeping session for pairing`);
      }
    }
  });

  // MINIMAL COMMANDS - JUST TO TEST PAIRING WORKS
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const m of messages) {
      try {
        if (!m.message) continue;
        if (m.key.remoteJid === 'status@broadcast') continue;
        const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || "";
        if (!text.startsWith('.')) continue;
        const cmd = text.slice(1).trim().split(' ')[0].toLowerCase();
        const from = m.key.remoteJid;
        if (cmd === 'ping') {
          const start = Date.now();
          await sock.sendMessage(from, { text: `🏓 Pong! ${Date.now() - start}ms\n> Da Licco MD 👑` }, { quoted: m });
        }
        if (cmd === 'menu') {
          await sock.sendMessage(from, { text: `🤖 *DA-LICCO MD*\n\n.menu - This menu\n.ping - Speed\n.owner - Owner info\n\nPairing works ✅\n> Powered by Da Licco 👑` }, { quoted: m });
        }
        if (cmd === 'owner') {
          await sock.sendMessage(from, { text: `👑 *OWNER*\n\nName: Da Licco Sakhile\nWhatsApp: +27786436908\nhttps://wa.me/27786436908` }, { quoted: m });
        }
      } catch (e) { console.log('Msg error:', e.message); }
    }
  });

  sessions.set(number, sock);
  return sock;
}

// ===== WAIT FOR SOCKET - FIXED =====
function waitForSocketReady(sock, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    if (sock.ws && sock.ws.readyState === 1) return resolve(true);
    const timer = setTimeout(() => {
      sock.ev.off('connection.update', onUpdate);
      reject(new Error('Socket did not open in time - try again, Render is waking up'));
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

// ===== PAIR - LATEST, MULTI-SESSION SAFE =====
app.post('/pair', async (req, res) => {
  try {
    let { number } = req.body;
    number = String(number || '').replace(/[^0-9]/g, '');
    if (!number) return res.json({ error: 'Enter number' });

    let sock = sessions.get(number);
    if (sock && (!sock.ws || sock.ws.readyState === 3)) {
      sessions.delete(number);
      sock = null;
    }
    if (!sock) sock = await startBot(number);

    // Only say Already linked if REALLY online
    const isReallyOnline = sock.ws && sock.ws.readyState === 1 && sock.user?.id;
    if (sock.authState.creds.registered && isReallyOnline) {
      return res.json({ success: 'Already linked' });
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

// ===== CLEAR - ONE NUMBER ONLY, MULTI-SESSION SAFE =====
app.post('/clear', async (req, res) => {
  try {
    let { number } = req.body;
    number = String(number || '').replace(/[^0-9]/g, '');
    const sock = sessions.get(number);
    if (sock) { try { sock.ws?.close(); } catch {} sessions.delete(number); }
    await fs.remove(path.join(__dirname, 'sessions', number)).catch(() => {});
    return res.json({ success: 'Session cleared, now pair again' });
  } catch (e) { return res.json({ error: e.message }); }
});

app.get('/clear/:number', async (req, res) => {
  try {
    const number = String(req.params.number).replace(/[^0-9]/g, '');
    const sock = sessions.get(number);
    if (sock) { try { sock.ws?.close(); } catch {} sessions.delete(number); }
    await fs.remove(path.join(__dirname, 'sessions', number)).catch(() => {});
    return res.send('✅ Session cleared for ' + number + ' - Other sessions NOT touched. Now pair again');
  } catch (e) { return res.send('Error: ' + e.message); }
});

app.get('/sessions', async (req, res) => {
  const list = [...sessions.keys()].map(n => ({
    number: n,
    ws: sessions.get(n)?.ws?.readyState,
    user: sessions.get(n)?.user?.id || null,
    registered: sessions.get(n)?.authState?.creds?.registered || false
  }));
  return res.json({ count: list.length, sessions: list });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Da-Licco MD | G4S running on ${PORT}`));

// ===== AUTO START ALL SAVED SESSIONS =====
async function autoStartAll() {
  const sessionsDir = path.join(__dirname, 'sessions');
  await fs.ensureDir(sessionsDir);
  let folders = fs.readdirSync(sessionsDir).filter(f => {
    try { return fs.statSync(path.join(sessionsDir, f)).isDirectory(); } catch { return false; }
  });
  folders = folders.filter(num => fs.existsSync(path.join(sessionsDir, num, 'creds.json')));
  console.log(`🔄 Auto-starting ${folders.length} session(s):`, folders);
  for (const num of folders) {
    try { await startBot(num); await new Promise(r => setTimeout(r, 1000)); } catch (e) { console.log(`❌ Failed ${num}:`, e.message); }
  }
}
autoStartAll(); 
