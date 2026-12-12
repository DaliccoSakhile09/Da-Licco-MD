// language/manager.js - Simple Language Manager for Da Licco MD
const fs = require('fs');
const path = require('path');

let data = { default: 'en', users: {}, groups: {} };
try {
  const jsonPath = path.join(__dirname, 'manager.json');
  if (fs.existsSync(jsonPath)) {
    data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  }
} catch {}

function getLang(userId) {
  return data.users?.[userId] || data.groups?.[userId] || data.default || 'en';
}

function setLang(userId, lang) {
  data.users[userId] = lang;
  try { fs.writeFileSync(path.join(__dirname, 'manager.json'), JSON.stringify(data, null, 2)); } catch {}
}

function t(key, lang = 'en') {
  return data.translations?.[lang]?.[key] || data.translations?.['en']?.[key] || key;
}

module.exports = { getLang, setLang, t, getText: t, getLanguage: getLang, setLanguage: setLang, data };
