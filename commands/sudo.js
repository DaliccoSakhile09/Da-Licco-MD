const fs=require('fs'),path=require('path');
const MAX_SUDO=5;
const file=path.join(__dirname,'../sudo.json');

function normalize(num){
 let n=String(num||'').replace(/[^0-9]/g,'');
 if(n.startsWith('0'))n='27'+n.slice(1);
 return n;
}
function loadSudo(owner){
 let list=[];
 try{list=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
 if(!Array.isArray(list))list=[];
 list=[...new Set(list.map(normalize).filter(n=>n.length>=7&&n.length<=15))];
 list=[owner,...list.filter(n=>n!==owner)].slice(0,MAX_SUDO);
 return list;
}
function saveSudo(list){
 try{fs.writeFileSync(file,JSON.stringify(list,null,2))}catch{}
}

module.exports={
 name:'sudo',
 alias:['listsudo','delsudo','addsudo'],
 category:'owner',
 desc:'Sudo management',
 async execute({reply,args,command,m,OWNER,realOwner,isOwner}){
  const owner=normalize(OWNER);
  let list=loadSudo(owner);
  saveSudo(list);
  const ctx=m.message?.extendedTextMessage?.contextInfo;
  const getNum=()=>{
   const mentioned=ctx?.mentionedJid?.[0];
   if(mentioned&&mentioned.endsWith('@s.whatsapp.net'))return normalize(mentioned.split('@')[0]);
   if(ctx?.participantAlt)return normalize(ctx.participantAlt.split('@')[0]);
   if(mentioned&&mentioned.endsWith('@lid'))return null;
   const raw=['add','del','delete','remove'].includes(args[1]?.toLowerCase())?args[2]:args[1];
   const num=normalize(raw);
   return num.length>=7&&num.length<=15?num:null;
  };
  const listText=()=>list.map((n,i)=>`│ ${i+1}. +${n}${n===owner?' 👑 OWNER':''}`).join('\n');
  const box=(title,body)=>`╭─「 DA-LICCO MD 👑 」\n│ 👑 *${title}*\n${body}\n│ Total: ${list.length}/${MAX_SUDO}\n╰────────────────\n> Try .help for more info.`;
  const sub=args[1]?.toLowerCase();
  if(command==='listsudo'||!sub||sub==='list'){
   if(!isOwner)return reply('❌ Sudo only');
   return reply(box('SUDO LIST',listText()+'\n│ .sudo add @user\n│ .sudo del @user'));
  }
  if(!realOwner)return reply('❌ Only real owner can manage sudo');
  const isAdd=command==='addsudo'||sub==='add';
  const isDel=command==='delsudo'||['del','delete','remove'].includes(sub);
  if(!isAdd&&!isDel)return reply(box('SUDO','│ .sudo add @user\n│ .sudo del @user\n│ .listsudo'));
  const num=getNum();
  if(!num)return reply('❌ Tag user or type number. LID mention alone cannot be saved, reply to their message or type number.');
  if(isAdd){
   if(list.includes(num))return reply(box('SUDO',`│ ✅ +${num} already sudo`));
   if(list.length>=MAX_SUDO)return reply(box('SUDO FULL',listText()+'\n│ Remove one first: .delsudo @user'));
   list.push(num);saveSudo(list);
   return reply(box('SUDO ADDED',`│ ✅ +${num}`));
  }
  if(num===owner)return reply(box('SUDO','│ ❌ Owner can never be removed'));
  if(!list.includes(num))return reply(box('SUDO',`│ ❌ +${num} is not sudo`));
  list=list.filter(n=>n!==num);saveSudo(list);
  return reply(box('SUDO REMOVED',`│ ✅ +${num}`));
 }
};
