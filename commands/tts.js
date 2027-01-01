const axios=require('axios');
module.exports={
 name:'tts',
 alias:['say','voice'],
 async execute({sock,from,m,reply,args}){
  let lang='en',words=args.slice(1);
  if(/^[a-z]{2}(-[A-Z]{2})?$/.test(args[1]||'')){lang=args[1];words=args.slice(2)}
  const text=words.join(' ')||m.message.extendedTextMessage?.contextInfo?.quotedMessage?.conversation||m.message.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text;
  if(!text)return reply('🎙️ .tts hello bro\n.tts zu Sawubona');
  if(text.length>200)return reply('❌ Max 200 characters');
  try{
   const url=`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`;
   const r=await axios.get(url,{responseType:'arraybuffer',timeout:30000,headers:{'User-Agent':'Mozilla/5.0'}});
   await sock.sendMessage(from,{
    audio:Buffer.from(r.data),
    mimetype:'audio/mpeg',
    ptt:false,
    fileName:'da-licco-tts.mp3'
   },{quoted:m});
  }catch(e){await reply('Weak connection, try again later')}
 }
};
