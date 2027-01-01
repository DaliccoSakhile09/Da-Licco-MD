const {style,fonts}=require('./menufont');

module.exports={
 name:'fancy',
 alias:['font','bold'],
 category:'tools',
 desc:'Make text fancy',
 async execute({m,reply,args}){
  let index=1;
  let words=args.slice(1);
  if(/^\d+$/.test(words[0]||'')){index=parseInt(words[0]);words=words.slice(1)}
  const quoted=m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const text=words.join(' ')||quoted?.conversation||quoted?.extendedTextMessage?.text||'';
  if(!text||index<1||index>fonts.length){
   return reply(`╭─「 DA-LICCO MD 👑 」\n│ ✨ *FANCY*\n│ Usage: .fancy Da Licco\n│ Usage: .fancy 2 Da Licco\n│ Fonts: 1-${fonts.length}, see .menufont\n╰────────────────\n> Powered by DA-LICCO MD`);
  }
  await reply(`╭─「 DA-LICCO MD 👑 」\n│ ✨ *FANCY*\n│ 📌 ${fonts[index-1].name}\n│ Normal: ${text}\n│ Fancy: ${style(text,index)}\n╰────────────────\n> Powered by DA-LICCO MD`);
 }
};
