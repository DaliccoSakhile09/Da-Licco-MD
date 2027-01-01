module.exports={
 name:'jid',
 alias:['getjid','getid','id'],
 category:'tools',
 desc:'Get JID',
 async execute({from,m,reply,args}){
  const ctx=m.message?.extendedTextMessage?.contextInfo;
  const mentioned=ctx?.mentionedJid?.[0];
  const quoted=ctx?.participant;
  let raw=String(args[1]||'').replace(/[^0-9]/g,'');
  let target=null,label='';
  if(mentioned){target=mentioned;label='Mentioned User'}
  else if(quoted){target=quoted;label='Replied User'}
  else if(raw.length>=7){
   if(raw.startsWith('0'))raw='27'+raw.slice(1);
   target=raw+'@s.whatsapp.net';label='Typed Number';
  }else if(from.endsWith('@g.us')){
   const you=m.key.participantAlt||m.key.participant||from;
   return reply(`╭─「 DA-LICCO MD 👑 」\n│ 🆔 *JID INFO*\n│ 👥 Group:\n│ ${from}\n│ 👤 You:\n│ ${you}\n│ 💡 .jid @user\n│ 💡 .jid 27786436908\n╰────────────────\n> Powered by Da Licco Sakhile`);
  }else{
   target=m.key.remoteJidAlt||m.key.participantAlt||m.key.participant||from;
   label='Your';
  }
  const isLid=target.endsWith('@lid');
  const isGroup=target.endsWith('@g.us');
  const idOnly=target.split('@')[0].split(':')[0];
  const alt=!mentioned&&quoted?ctx?.participantAlt:null;
  await reply(
`╭─「 DA-LICCO MD 👑 」\n│ 🆔 *JID INFO*\n│ 📌 Type: ${label}\n│ ${isGroup?'👥 Group ID':isLid?'🔒 LID':'📱 Number'}: ${isLid||isGroup?idOnly:'+'+idOnly}\n│ 🆔 JID:\n│ ${target}${alt?`\n│ 📱 Real JID:\n│ ${alt}`:''}\n╰────────────────\n> Powered by Da Licco Sakhile`
  );
 }
};
