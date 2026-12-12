const fs = require('fs');
const path = require('path');

// ===== KING MOVE: TRIPLE LOCK, NO INDEX =====
// Lock 1: execute() arms listener
// Lock 2: check() auto-arms on every message via antistatus hook / any caller
// Lock 3: dedupe + all ViewOnce shapes + save, never delete

let listenerOn = false;
let currentSock = null;
let currentDownload = null;
const savedIds = new Set(); // dedupe - never save same VV twice

function getSettings() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, '../settings.json'), 'utf8')); } catch { return { antivv: false }; }
}
function isOn() {
  return getSettings().antivv === true;
}

// Unwrap ALL Baileys wrappers - this is the puzzle part
function unwrapViewOnce(msg) {
  if (!msg) return null;
  // Direct
  if (msg.viewOnceMessage) return msg.viewOnceMessage.message;
  if (msg.viewOnceMessageV2) return msg.viewOnceMessageV2.message;
  if (msg.viewOnceMessageV2Extension) return msg.viewOnceMessageV2Extension.message;
  // Ephemeral wrapper: ephemeralMessage -> message -> viewOnceMessage
  if (msg.ephemeralMessage) return unwrapViewOnce(msg.ephemeralMessage.message);
  // Document with caption / etc - still check inside
  // Edited / etc
  if (msg.editedMessage) return unwrapViewOnce(msg.editedMessage.message);
  return null;
}

async function saveOne(sock, m, downloadFn) {
  try {
    const keyId = m.key?.id;
    if (!keyId || savedIds.has(keyId)) return;
    if (!isOn()) return;
    if (m.key.fromMe) return;
    if (m.key.remoteJid === 'status@broadcast') return;

    const vvInner = unwrapViewOnce(m.message);
    if (!vvInner) return;

    savedIds.add(keyId);
    if (savedIds.size > 500) savedIds.delete(savedIds.values().next().value);

    const botJid = sock.user?.id?.split(':')[0] + '@s.whatsapp.net';
    if (!botJid || botJid === '@s.whatsapp.net') return;

    const sender = m.key.participant || m.key.remoteJid;
    const senderTag = '@' + sender.split('@')[0];
    const cap = vvInner?.imageMessage?.caption || vvInner?.videoMessage?.caption || vvInner?.documentMessage?.caption || '';

    // 1. SAVE INFO FIRST - so even if media fails, you know who sent VV
    await sock.sendMessage(botJid, {
      text: `👀 *ANTIVV SAVED | G4S*\n\n👤 From: ${senderTag}\n💬 Chat: ${m.key.remoteJid}\n📝 Caption: ${cap || 'No caption'}\n\nSaved, not deleted. You can view it many times. 👑\n\nTry .help for more info.`,
      mentions: [sender]
    }).catch(()=>{});

    const dl = downloadFn || currentDownload;
    if (!dl) {
      // Fallback: try to require Baileys downloader if index didn't pass it
      try { const b = require('@whiskeysockets/baileys'); currentDownload = b.downloadContentFromMessage; } catch {}
    }
    const download = dl || currentDownload;
    if (!download) {
      await sock.sendMessage(botJid, { text: `⚠️ Saved info for ${senderTag} but media download function not available. Reply with .vv to try manual.` }).catch(()=>{});
      return;
    }

    // 2. SAVE MEDIA - ANY TYPE
    try {
      if (vvInner.imageMessage) {
        const stream = await download(vvInner.imageMessage, 'image');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        if (buf.length > 0) await sock.sendMessage(botJid, { image: buf, caption: `👀 Saved ViewOnce Image from ${senderTag}\n${cap}`, mentions: [sender] }).catch(()=>{});
      } else if (vvInner.videoMessage) {
        const stream = await download(vvInner.videoMessage, 'video');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        if (buf.length > 0) await sock.sendMessage(botJid, { video: buf, caption: `👀 Saved ViewOnce Video from ${senderTag}\n${cap}`, mentions: [sender] }).catch(()=>{});
      } else if (vvInner.audioMessage) {
        const stream = await download(vvInner.audioMessage, 'audio');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        if (buf.length > 0) {
          await sock.sendMessage(botJid, { audio: buf, mimetype: 'audio/ogg; codecs=opus', ptt: vvInner.audioMessage.ptt || true }).catch(()=>{});
          await sock.sendMessage(botJid, { text: `👀 Saved ViewOnce Voice from ${senderTag}`, mentions: [sender] }).catch(()=>{});
        }
      } else if (vvInner.documentMessage) {
        const stream = await download(vvInner.documentMessage, 'document');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        if (buf.length > 0) await sock.sendMessage(botJid, { document: buf, mimetype: vvInner.documentMessage.mimetype || 'application/octet-stream', fileName: vvInner.documentMessage.fileName || 'saved-viewonce' }).catch(()=>{});
      } else if (vvInner.stickerMessage) {
        const stream = await download(vvInner.stickerMessage, 'sticker');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        if (buf.length > 0) await sock.sendMessage(botJid, { sticker: buf }).catch(()=>{});
      } else {
        await sock.sendMessage(botJid, { text: `👀 Saved ViewOnce - other media from ${senderTag}\nType: ${Object.keys(vvInner)[0] || 'unknown'}` }).catch(()=>{});
      }
      console.log('👀 Antivv SAVED ViewOnce from', sender);
    } catch(e){ console.log('Antivv media save failed', e.message); }
  } catch(e){ console.log('Antivv saver error', e.message); }
}

function armListener(sock, downloadFn) {
  if (!sock?.ev?.on) return false;
  if (downloadFn) currentDownload = downloadFn;
  if (listenerOn && currentSock === sock) return true;
  // If sock changed (restart / reconnect), re-arm
  listenerOn = true;
  currentSock = sock;
  try {
    sock.ev.on('messages.upsert', async ({ messages }) => {
      if (!messages) return;
      for (const m of messages) await saveOne(sock, m, currentDownload);
    });
    console.log('👀 Antivv listener ARMED - King Move, no index touch');
    return true;
  } catch(e){ console.log('Antivv arm failed', e.message); return false; }
}

module.exports = {
  name: 'antivv',
  alias: ['anti-viewonce', 'antiviewonce'],
  category: 'owner',
  desc: 'Auto-save all ViewOnce to bot itself - King Move, no index needed',

  // ===== LOCK 2: check() - called on every message if any hook calls it =====
  // Index already calls antistatus.check on every group message.
  // If you add 1 line in antistatus.js to call this, it auto-arms after restart with NO index change.
  // Even without that, execute() below arms it.
  async check({ sock, m, downloadContentFromMessage }) {
    try {
      if (!sock || !m) return false;
      if (downloadContentFromMessage) currentDownload = downloadContentFromMessage;
      // Auto-arm on first message after restart if setting is ON
      if (isOn()) armListener(sock, currentDownload);
      // Also try to save this message itself (covers case where listener missed it)
      if (isOn() && m.message) await saveOne(sock, m, currentDownload);
      return false; // never block other handlers, return false = let message continue
    } catch { return false; }
  },

  // ===== LOCK 1: execute() - .antivv on / off =====
  async execute({ sock, reply, arg, settings, isOwner, downloadContentFromMessage }) {
    if (!isOwner) return reply("❌ Only owner can use AntiVV 👑");
    if (downloadContentFromMessage) currentDownload = downloadContentFromMessage;

    const settingsPath = path.join(__dirname, '../settings.json');
    let fileSettings = getSettings();
    const save = (newVal) => {
      fileSettings.antivv = newVal;
      try { fs.writeFileSync(settingsPath, JSON.stringify(fileSettings, null, 2)); } catch {}
      if (settings) settings.antivv = newVal;
    };

    if (arg === 'on') {
      save(true);
      armListener(sock, currentDownload);
      return reply("👀 *AntiVV ON ✅*\n\nAll ViewOnce will now be SAVED to BOT ITSELF.\n\nSaves: photo, video, voice, document, sticker - any media.\nSaved, not deleted. View it many times.\n\nBot is public, so it won't spam owner DM.\nTo turn off: `.antivv off`\n\nTry .help for more info.");
    }
    if (arg === 'off') {
      save(false);
      return reply("👀 *AntiVV OFF ❌*\n\nBack to manual `.vv` only.\nReply to a ViewOnce with `.vv` to see it.\n\nTry .help for more info.");
    }
    const current = fileSettings.antivv ?? settings?.antivv ?? false;
    const status = current ? "ON ✅" : "OFF ❌";
    // If it's ON but listener died (restart), re-arm now
    if (current) armListener(sock, currentDownload);
    return reply(`👀 *AntiVV is: ${status}*\n\n.antivv on - Auto-save to bot itself\n.antivv off - Manual .vv only\n\nTry .help for more info.`);
  }
};
