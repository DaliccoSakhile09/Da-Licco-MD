const {downloadContentFromMessage}=require('@whiskeysockets/baileys');

async function download(msg,type){
 const stream=await downloadContentFromMessage(msg,type);
 let buf=Buffer.from([]);
 for await(const c of stream)buf=Buffer.concat([buf,c]);
 return buf;
}
function unwrap(msg){
 return msg?.viewOnceMessage?.message||
        msg?.viewOnceMessageV2?.message||
        msg?.viewOnceMessageV2Extension?.message||
        msg?.ephemeralMessage?.message||
        msg;
}

module.exports={
 name:'save',
 alias:['savestatus','sv'],
 category:'tools',
 desc:'Save status - reply to a status to save it',
 async execute({sock,from,m,reply}){
  try{
   const context=m.message?.extendedTextMessage?.contextInfo;
   const quoted=unwrap(context?.quotedMessage);
   const participant=context?.participant;
   const imgMsg=quoted?.imageMessage;
   const vidMsg=quoted?.videoMessage;
   const audMsg=quoted?.audioMessage;
   const stickerMsg=quoted?.stickerMessage;
   const textMsg=quoted?.conversation||quoted?.extendedTextMessage?.text;
   if(!imgMsg&&!vidMsg&&!audMsg&&!stickerMsg&&!textMsg){
    return reply('╭─「 DA-LICCO MD 👑 」\n│ 💾 *STATUS SAVER*\n│ Reply to a status\n│ then type .save\n│ 📸 Image 🎥 Video\n│ 🎙️ Audio 📝 Text\n╰────────────────\n> Powered by Da Licco Sakhile');
   }
   const sender=participant?`@${participant.split('@')[0]}`:'Someone';
   const mentions=participant?[participant]:[];
   const caption=cap=>`╭─「 DA-LICCO MD 👑 」\n│ 💾 *SAVED STATUS*\n│ 👤 From: ${sender}\n│ 📝 ${cap||'No caption'}\n╰────────────────\n> Powered by Da Licco Sakhile`;
   await reply('💾 Saving status...');
   if(imgMsg){
    await sock.sendMessage(from,{image:await download(imgMsg,'image'),caption:caption(imgMsg.caption),mentions},{quoted:m});
    return;
   }
   if(vidMsg){
    await sock.sendMessage(from,{video:await download(vidMsg,'video'),mimetype:vidMsg.mimetype||'video/mp4',caption:caption(vidMsg.caption),mentions},{quoted:m});
    return;
   }
   if(audMsg){
    await sock.sendMessage(from,{audio:await download(audMsg,'audio'),mimetype:audMsg.mimetype||'audio/ogg; codecs=opus',ptt:!!audMsg.ptt},{quoted:m});
    await sock.sendMessage(from,{text:caption('Audio status'),mentions},{quoted:m});
    return;
   }
   if(stickerMsg){
    await sock.sendMessage(from,{sticker:await download(stickerMsg,'sticker')},{quoted:m});
    await sock.sendMessage(from,{text:caption('Sticker status'),mentions},{quoted:m});
    return;
   }
   await sock.sendMessage(from,{text:caption(textMsg),mentions},{quoted:m});
  }catch(e){
   console.log('save error:',e.message);
   await reply('Weak connection, try again later');
  }
 }
};
