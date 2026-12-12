const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'todo',
  alias: ['todos', 'task', 'note', 'notes', 'save'],
  category: 'tools',
  desc: 'Todo + Note in one - .todo / .note',
  async execute({ reply, args, senderId, command }) {
    // If command is note/note alias, treat as note, else todo
    const isNote = ['note', 'notes', 'save'].includes(command);

    const file = path.join(__dirname, isNote ? '../notes.json' : '../todo.json');
    let data = {};
    try { data = JSON.parse(fs.readFileSync(file)); } catch { data = {}; }
    if (!data[senderId]) data[senderId] = [];
    const save = () => fs.writeFileSync(file, JSON.stringify(data, null, 2));
    const sub = args[1]?.toLowerCase();
    const label = isNote ? 'NOTE' : 'TODO';
    const emoji = isNote ? '📝' : '📝';

    if (sub === 'add') {
      const item = args.slice(2).join(' ');
      if (!item) return reply(`${emoji} Usage: \`.${isNote ? 'note' : 'todo'} add ${isNote ? 'my number' : 'buy bread'}\`\n\nTry .help for more info.`);
      data[senderId].push(item); save();
      return reply(`✅ Added to ${label}:\n${item}\n\nTotal: ${data[senderId].length}\n\nTry .help for more info.`);
    }
    if (sub === 'del' || sub === 'done' || sub === 'remove') {
      const idx = parseInt(args[2]) - 1;
      if (isNaN(idx) || !data[senderId][idx]) return reply(`❌ Wrong number. Use \`.${isNote ? 'note' : 'todo'} list\``);
      const removed = data[senderId].splice(idx, 1)[0]; save();
      return reply(`✅ Done: ${removed}\n\nTry .help for more info.`);
    }
    if (sub === 'clear') { data[senderId] = []; save(); return reply(`🗑️ ${label} cleared.\n\nTry .help for more info.`); }
    if (data[senderId].length === 0) return reply(`${emoji} ${label} empty.\n\n\`.${isNote ? 'note' : 'todo'} add ...\`\n\nTry .help for more info.`);
    const list = data[senderId].map((t, i) => `${i+1}. ${t}`).join('\n');
    return reply(`${emoji} *YOUR ${label}${isNote ? ' - PRIVATE' : ''}*\n\n${list}\n\nTry .help for more info.`);
  }
};
