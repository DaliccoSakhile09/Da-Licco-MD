module.exports={
 name:'delgcstatus',
 alias:['delstatus','delgcs'],
 category:'owner',
 desc:'Delete group status',
 async execute({sock,from,m,reply,senderId,isOwner}){
  try{
   if(!isOwner)return reply('❌ Sudo only');
   const q=m.message?.extendedTextMessage?.contextInfo;
   if(!q?.quotedMessage||!q?.stanzaId)return reply('❌ Reply to group status with `.delgcstatus`');
   const botId=sock.user?.id?.split(':')[0].split('@')[0];
   const botLid=sock.user?.lid?.split(':')[0].split('@')[0];
   const participant=q.participant||null;
   const participantId=participant?.split('@')[0].split(':')[0];
   const fromMe=!participant||participantId===botId||participantId===botLid;
   if(from.endsWith('@g.us')){
    const meta=await sock.groupMetadata(from);
    const find=id=>meta.participants.find(p=>{
     const pid=p.id.split('@')[0].split(':')[0];
     const phone=String(p.phoneNumber||'').split('@')[0];
     const lid=String(p.lid||'').split('@')[0];
     return p.id===id||pid===id?.split('@')[0]||phone===id?.split('@')[0]||lid===id?.split('@')[0];
    });
    const sender=find(senderId);
    const bot=find(botId)||find(botLid);
    if(!m.key.fromMe&&!sender?.admin)return reply('❌ Admin + Sudo only');
    if(!fromMe&&!bot?.admin)return reply('❌ Bot must be admin');
    await sock.sendMessage(from,{delete:{remoteJid:from,fromMe,id:q.stanzaId,participant:fromMe?undefined:participant}});
    return reply('✅ Group status deleted');
   }
   if(!fromMe)return reply('❌ In DM, only bot own status can be deleted. Use in group for group status.');
   await sock.sendMessage('status@broadcast',{delete:{remoteJid:'status@broadcast',fromMe:true,id:q.stanzaId,participant:undefined}});
   await reply('✅ Status deleted');
  }catch(e){
   console.log('delgcstatus error:',e.message);
   await reply('Weak connection, try again later');
  }
 }
};
