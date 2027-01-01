module.exports={
 name:'del',
 alias:['delete'],
 category:'owner',
 desc:'Delete replied message',
 async execute({sock,from,m,reply,isOwner,senderId}){
  if(!isOwner)return reply('❌ Sudo only');
  const q=m.message?.extendedTextMessage?.contextInfo;
  if(!q?.stanzaId)return reply('❌ Reply to a message with `.del`');
  const botId=sock.user?.id?.split(':')[0].split('@')[0];
  const botLid=sock.user?.lid?.split(':')[0].split('@')[0];
  const participant=q.participant||null;
  const participantId=participant?.split('@')[0].split(':')[0];
  const fromMe=!participant||participantId===botId||participantId===botLid;
  if(from.endsWith('@g.us')){
   try{
    const meta=await sock.groupMetadata(from);
    const sender=meta.participants.find(p=>p.id===senderId||p.phoneNumber===senderId||p.lid===senderId);
    const bot=meta.participants.find(p=>{
     const id=p.id.split('@')[0].split(':')[0];
     const phone=String(p.phoneNumber||'').split('@')[0];
     const lid=String(p.lid||'').split('@')[0];
     return id===botId||id===botLid||phone===botId||lid===botLid;
    });
    if(!m.key.fromMe&&!sender?.admin)return reply('❌ Admin + Sudo only');
    if(!fromMe&&!bot?.admin)return reply('❌ Bot must be admin to delete other people messages');
   }catch(e){
    console.log('del admin check:',e.message);
    return reply('Weak connection, try again later');
   }
  }
  try{
   await sock.sendMessage(from,{
    delete:{
     remoteJid:from,
     id:q.stanzaId,
     fromMe,
     participant:fromMe?undefined:participant
    }
   });
  }catch(e){
   console.log('del error:',e.message);
   await reply('❌ Delete failed');
  }
 }
};
