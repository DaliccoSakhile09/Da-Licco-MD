const express = require('express');
const fs = require('fs-extra');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, downloadContentFromMessage } = require('@whiskeysockets/baileys');

const app = express();
app.use(express.json());
app.use(express.static('public'));
const PORT = process.env.PORT || 3000;

const OWNER = "27786436908";
const sessions = new Map();
let settings = { antilink: false, antidelete: false, antistatus: false, autoviewstatus: false, autoreact: false, antibot: false, autoread: false };

const MENU = `*╭─═══════════════⊷❍*
*┇*✾╭┉┉┉┉┉┉┉┉┉┉━┈᛭*
*┋❁┋. ʙᴏᴛ ɴᴀᴍᴇ: DA-LICCO MD*
*┋❁┋. ᴄᴏᴍᴍᴀɴᴅs: 200+*
*┋❁┋. ᴅᴇᴠ : GHOST*
*┋❁┋. ᴘʟᴀᴛғᴏʀᴍ: LINUX*
*┋❁┋. ᴏᴡɴᴇʀ : GHOST*
*┋❁┋. ᴍᴏᴅᴇ: PUBLIC*
*┇*✾╰┉┉┉┉┉┉
