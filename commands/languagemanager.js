const fs = require('fs');
const path = require('path');

let data = { default: 'en', users: {}, groups: {} };
try {
  data = JSON.parse(fs.readFileSync(path.join(__dirname, '../languagemanager.json'), 'utf8'));
} catch {}

function getLang(userId) {
  return data.users?.[userId] || data.groups?.[userId] || data.default || 'en';
}
function setLang(userId, lang) {
  data.users[userId] = lang;
  try { fs.writeFileSync(path.join(__dirname, '../languagemanager.json'), JSON.stringify(data, null, 2)); } catch {}
}
function t(key, lang = 'en') {
  return data.translations?.[lang]?.[key] || data.translations?.['en']?.[key] || key;
}

module.exports = { getLang, setLang, t, getText: t, data };
