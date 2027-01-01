module.exports={
 name:'cjid',
 alias:['chatjid','chatid'],
 category:'tools',
 desc:'Chat JID',
 async execute({from,m,reply}){
  const type=from.endsWith('@g.us')?'Group':
             from.endsWith('@newsletter')?'Channel':
             from==='status@broadcast'?'Status':
             from.endsWith('@lid')?'DM (LID)':'DM';
  const alt=m.key.remoteJidAlt;
  await reply(
`╭─「 DA-LICCO MD 👑 」
│ 🆔 *CHAT JID*
│ 📌 Type: ${type}
│ 💬 JID:
│ ${from}${alt?`\n│ 📱 Real JID:\n│ ${alt}`:''}
╰────────────────
> Powered by DA-LICCO MD`
  );
 }
};
