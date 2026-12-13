// commands/viewonce.js - FIXED + ALIAS vv / vv2
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { getCurrentFont, applyFont } = require('./menufont');
const { getCurrentStyle } = require('./menustyle');
const langManager = require('../language/manager');

const translations = {
    'en': {
        title: "VIEW ONCE REVEALER",
        processing: "Processing view-once media...",
        not_view_once: "This is not a view-once message!",
        reply_prompt: "📸 Reply to a view-once message with .vv",
        revealed: "🔓 Media revealed in this chat",
        unsupported: "Unsupported view-once type!",
        image_revealed: "📸 View Once Image Revealed! 🔓",
        video_revealed: "🎥 View Once Video Revealed! 🔓",
        voice_revealed: "🎵 View Once Voice Revealed! 🔓",
        powered_by: "Powered by Da Licco-MD",
        error: "Error"
    },
};

function getTranslation(langCode, key) {
    return translations[langCode]?.[key] || translations['en'][key] || key;
}
function buildStyledMessage(styleId, title, contentLines) {
    let menu = `╭──◆「 *${title}* 」◆\n├\n`;
    for (const line of contentLines) menu += `├◇ ${line}\n`;
    menu += `├\n╰─┬─★─☆─♪♪─★\n\n╭──◆「 *Da licco-MD* 」◆\n╰───★─☆─♪♪─◆`;
    return menu;
}
function streamToBuffer(stream) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', (c) => chunks.push(c));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
    });
}

async function viewOnceCommand(sock, chatId, message) {
    try {
        const senderId = message.key.participant || message.key.remoteJid;
        const userId = senderId.split('@')[0];
        const userLang = langManager.getUserLanguage(userId);
        const t = (key) => getTranslation(userLang, key);
        const fontId = getCurrentFont();
        const styleId = getCurrentStyle();

        // FIX: get quoted from ANY message type, not just extendedText
        const msgContent = message.message || {};
        const quotedMessage = msgContent.extendedTextMessage?.contextInfo?.quotedMessage
            || msgContent.imageMessage?.contextInfo?.quotedMessage
            || msgContent.videoMessage?.contextInfo?.quotedMessage
            || msgContent.conversation ? msgContent.extendedTextMessage?.contextInfo?.quotedMessage : null;

        // Fallback: also check directly
        const quoted = quotedMessage || msgContent.extendedTextMessage?.contextInfo?.quotedMessage;

        if (!quoted) {
            const content = ['📸 Reply to a view-once message with .vv', '', '*Usage:* .vv', '*Also try:* .vv2'];
            let msg = buildStyledMessage(styleId, t('title'), content);
            msg = applyFont(msg, fontId);
            return await sock.sendMessage(chatId, { text: msg }, { quoted: message });
        }

        // FIX: unwrap ALL possible view-once paths
        let viewOnceContent = null;
        let foundPath = '';

        const candidates = [
            quoted.viewOnceMessageV2,
            quoted.viewOnceMessageV2Extension,
            quoted.viewOnceMessage,
            quoted.message?.viewOnceMessageV2,
            quoted.message?.viewOnceMessageV2Extension,
            quoted.message?.viewOnceMessage,
            quoted.ephemeralMessage?.message?.viewOnceMessageV2,
            quoted.ephemeralMessage?.message?.viewOnceMessageV2Extension,
            quoted.ephemeralMessage?.message?.viewOnceMessage,
            // NEW: viewOnce inside ephemeral > viewOnceMessageV2 > message
            quoted.viewOnceMessageV2?.message,
            quoted.ephemeralMessage?.message?.viewOnceMessageV2?.message,
        ];

        for (const c of candidates) {
            if (c) { viewOnceContent = c; foundPath = 'found'; break; }
        }

        // Direct media with viewOnce flag
        if (!viewOnceContent) {
            if (quoted.imageMessage?.viewOnce === true || quoted.imageMessage?.isViewOnce === true) {
                viewOnceContent = { message: { imageMessage: quoted.imageMessage } };
            } else if (quoted.videoMessage?.viewOnce === true || quoted.videoMessage?.isViewOnce === true) {
                viewOnceContent = { message: { videoMessage: quoted.videoMessage } };
            } else if (quoted.audioMessage?.viewOnce === true || quoted.audioMessage?.isViewOnce === true) {
                viewOnceContent = { message: { audioMessage: quoted.audioMessage } };
            } else if (quoted.message?.imageMessage?.viewOnce) {
                viewOnceContent = { message: { imageMessage: quoted.message.imageMessage } };
            } else if (quoted.message?.videoMessage?.viewOnce) {
                viewOnceContent = { message: { videoMessage: quoted.message.videoMessage } };
            }
        }

        console.log('🔍 VV FOUND:', !!viewOnceContent, foundPath);

        if (!viewOnceContent) {
            const content = ['❌ This is not a view-once message!'];
            let msg = buildStyledMessage(styleId, t('error'), content);
            msg = applyFont(msg, fontId);
            return await sock.sendMessage(chatId, { text: msg }, { quoted: message });
        }

        await sock.sendMessage(chatId, { text: '⏳ ' + t('processing') }, { quoted: message });

        // FIX: viewOnceContent can BE the message itself, or have .message inside
        const mediaMsg = viewOnceContent.message || viewOnceContent;
        let mediaMessage = null;

        if (mediaMsg?.imageMessage) {
            const stream = await downloadContentFromMessage(mediaMsg.imageMessage, 'image');
            const buffer = await streamToBuffer(stream);
            mediaMessage = { image: buffer, caption: `${t('image_revealed')}\n\n*${t('powered_by')}*` };
        } else if (mediaMsg?.videoMessage) {
            const stream = await downloadContentFromMessage(mediaMsg.videoMessage, 'video');
            const buffer = await streamToBuffer(stream);
            mediaMessage = { video: buffer, caption: `${t('video_revealed')}\n\n*${t('powered_by')}*` };
        } else if (mediaMsg?.audioMessage) {
            const stream = await downloadContentFromMessage(mediaMsg.audioMessage, 'audio');
            const buffer = await streamToBuffer(stream);
            mediaMessage = { audio: buffer, ptt: mediaMsg.audioMessage.ptt === true, mimetype: mediaMsg.audioMessage.mimetype || 'audio/ogg; codecs=opus' };
        } else {
            const content = ['❌ ' + t('unsupported')];
            let msg = buildStyledMessage(styleId, t('error'), content);
            msg = applyFont(msg, fontId);
            await sock.sendMessage(chatId, { text: msg }, { quoted: message });
            return;
        }

        await sock.sendMessage(chatId, mediaMessage, { quoted: message });
        const content = ['🔓 ' + t('revealed')];
        let msg = buildStyledMessage(styleId, t('title'), content);
        msg = applyFont(msg, fontId);
        await sock.sendMessage(chatId, { text: msg }, { quoted: message });

    } catch (error) {
        console.error('ViewOnce Error:', error);
        await sock.sendMessage(chatId, { text: `❌ Error: ${error.message}` }, { quoted: message });
    }
}

// --- ALIAS FIX: This is the important part ---
// Works with BOTH loaders: if bot uses filename, or uses .commands
viewOnceCommand.commands = ['vv', 'vv2', 'viewonce', 'view_once'];
viewOnceCommand.command = 'vv';
viewOnceCommand.aliases = ['vv', 'vv2', 'viewonce'];

module.exports = viewOnceCommand;
module.exports.viewOnceCommand = viewOnceCommand;
module.exports.commands = viewOnceCommand.commands;
module.exports.aliases = viewOnceCommand.aliases;
