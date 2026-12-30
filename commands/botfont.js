const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'botfont.json');
let settings = { font: 'normal' };
try { settings = { ...settings, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
const save = () => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(settings, null, 2));
};

// ===== FONT LIST =====
// name: [uppercaseStart, lowercaseStart, digitStart]
const FONTS = {
  bold: [0x1D400, 0x1D41A, 0x1D7CE],          // 𝐃𝐚 𝐋𝐢𝐜𝐜𝐨
  italic: [0x1D434, 0x1D44E, null],           // 𝐷𝑎 𝐿𝑖𝑐𝑐𝑜
  bolditalic: [0x1D468, 0x1D482, null],       // 𝑫𝒂 𝑳𝒊𝒄𝒄𝒐
  script: [0x1D49C, 0x1D4B6, null],           // 𝒟𝒶 ℒ𝒾𝒸𝒸ℴ
  boldscript: [0x1D4D0, 0x1D4EA, null],       // 𝓓𝓪 𝓛𝓲𝓬𝓬𝓸
  fraktur: [0x1D504, 0x1D51E, null],          // 𝔇𝔞 𝔏𝔦𝔠𝔠𝔬
  boldfraktur: [0x1D56C, 0x1D586, null],      // 𝕯𝖆 𝕷𝖎𝖈𝖈𝖔
  doublestruck: [0x1D538, 0x1D552, 0x1D7D8],  // 𝔻𝕒 𝕃𝕚𝕔𝕔𝕠
  sans: [0x1D5A0, 0x1D5BA, 0x1D7E2],          // 𝖣𝖺 𝖫𝗂𝖼𝖼𝗈
  sansbold: [0x1D5D4, 0x1D5EE, 0x1D7EC],      // 𝗗𝗮 𝗟𝗶𝗰𝗰𝗼
  sansitalic: [0x1D608, 0x1D622, null],       // 𝘋𝘢 𝘓𝘪𝘤𝘤𝘰
  sansbolditalic: [0x1D63C, 0x1D656, null],   // 𝘿𝙖 𝙇𝙞𝙘𝙘𝙤
  monospace: [0x1D670, 0x1D68A, 0x1D7F6],     // 𝙳𝚊 𝙻𝚒𝚌𝚌𝚘
  circled: [0x24B6, 0x24D0, 'circled'],       // Ⓓⓐ Ⓛⓘⓒⓒⓞ
  fullwidth: [0xFF21, 0xFF41, 0xFF10],        // Ｄａ Ｌｉｃｃｏ
  smallcaps: 'smallcaps',                     // Dᴀ Lɪᴄᴄᴏ
  squared: [0x1F130, 0x1F130, null],          // 🄳🄰 🄻🄸🄲🄲🄾
  negativesquared: [0x1F170, 0x1F170, null],  // 🅳🅰 🅻🅸🅲🅲🅾
  normal: null                                // Da Licco
};
const NAMES = Object.keys(FONTS);

const EXCEPTIONS = {
  italic: { h: 'ℎ' },
  script: { B:'ℬ',E:'ℰ',F:'ℱ',H:'ℋ',I:'ℐ',L:'ℒ',M:'ℳ',R:'ℛ',e:'ℯ',g:'ℊ',o:'ℴ' },
  fraktur: { C:'ℭ',H:'ℌ',I:'ℑ',R:'ℜ',Z:'ℨ' },
  doublestruck: { C:'ℂ',H:'ℍ',N:'ℕ',P:'ℙ',Q:'ℚ',R:'ℝ',Z:'ℤ' }
};
const SMALL = {a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};

function transform(text, fontName) {
  const font = FONTS[fontName];
  if (!font) return text;
  const plain = String(text).normalize('NFKC');
  return [...plain].map((c) => {
    if (EXCEPTIONS[fontName]?.[c]) return EXCEPTIONS[fontName][c];
    if (font === 'smallcaps')
      return c === c.toLowerCase() && SMALL[c] ? SMALL[c] : c;
    if (c >= 'A' && c <= 'Z')
      return String.fromCodePoint(font[0] + c.charCodeAt(0) - 65);
    if (c >= 'a' && c <= 'z')
      return String.fromCodePoint(font[1] + c.charCodeAt(0) - 97);
    if (c >= '0' && c <= '9' && font[2] === 'circled')
      return c === '0' ? '⓪' : String.fromCodePoint(0x2460 + Number(c) - 1);
    if (c >= '0' && c <= '9' && font[2])
      return String.fromCodePoint(font[2] + Number(c));
    return c;
  }).join('');
}

// Do not break links, mentions, pairing codes or code blocks
function transformSafe(text) {
  if (!text || settings.font === 'normal') return text;
  if (/PAIRING CODE|```/.test(text)) return text;
  return String(text).split(/(https?:\/\/\S+|wa\.me\/\S+|@\d{5,})/g)
    .map((part, i) => i % 2 ? part : transform(part, settings.font))
    .join('');
}

module.exports = {
  name: 'botfont',
  alias: ['botstyle', 'font', 'fonts'],
  description: 'Change font for all bot replies',
  category: 'owner',
  transform, transformSafe,
  getFont: () => settings.font,

  async execute({ reply, args, isSudo }) {
    const choice = String(args?.[1] || '').toLowerCase();
    if (!choice || choice === 'list') {
      const list = NAMES.map((name, i) =>
        `${i + 1}. ${transform('Da Licco G4S Bot', name)}`).join('\n');
      return reply(
        `🎨 *BOT FONT*\nCurrent: *${settings.font}*\n\n${list}\n\n` +
        `Change: .botfont 5\nOff: .botfont off`
      );
    }
    if (!isSudo) return reply('❌ Owner/Sudo only');
    if (['off', 'reset', 'normal'].includes(choice)) {
      settings.font = 'normal';
    } else {
      const name = NAMES[Number(choice) - 1] ||
        NAMES.find((n) => n === choice.replace(/[^a-z]/g, ''));
      if (!name) return reply('❌ Pick 1 to ' + NAMES.length);
      settings.font = name;
    }
    save();
    return reply(`✅ Bot font: ${settings.font}`);
  }
};
