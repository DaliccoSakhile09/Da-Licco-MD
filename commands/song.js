const axios=require('axios');
function findDeep(obj,seen=new Set()){
 if(!obj)return null;
 if(typeof obj==='string'){
  return obj.startsWith('http')&&!/\.(jpg|jpeg|png|webp)(\?|$)/i.test(obj)?obj:null;
 }
 if(typeof obj!=='object'||seen.has(obj))return null;
 seen.add(obj);
 for(const k of ['mp3','audio','download_url','download','url','link','result','data']){
  if(obj[k]){const f=findDeep(obj[k],seen);if(f)return f}
 }
 for(const v of Object.values(obj)){const f=findDeep(v,seen);if(f)return f}
 return null;
}
async function packageAudio(url){
 try{
  const {alldl}=require('rahad-all-downloader-v2');
  const fn=alldl.ytmp3||alldl.youtube||alldl.yt;
  if(fn){
   const r=await fn(url);
   console.log('rahad song:',JSON.stringify(r).slice(0,500));
   const f=findDeep(r);if(f)return f;
  }
 }catch(e){console.log('rahad song:',e.message)}
 try{
  const btch=require('btch-downloader');
  const fn=btch.ytmp3||btch.youtube;
  if(fn){
   const r=await fn(url);
   console.log('btch song:',JSON.stringify(r).slice(0,500));
   const f=findDeep(r);if(f)return f;
  }
 }catch(e){console.log('btch song:',e.message)}
 return null;
}
module.exports={
 name:'song',
 alias:['music','play','ytmp3'],
 category:'download',
 desc:'Download song',
 async execute({sock,from,m,reply,args,command}){
  const query=args.slice(1).join(' ').trim();
  if(!query)return reply(`❌ Usage: .${command} Central Cee Doja`);
  let video=null;
  if(/youtube\.com|youtu\.be/i.test(query)){
   video={url:query,title:'YouTube Song',thumbnail:null};
  }
  if(!video)try{
   const yts=require('yt-search');
   const search=await yts(query);
   if(search.videos?.length)video=search.videos[0];
  }catch(e){console.log('yts:',e.message)}
  if(!video)try{
   const res=await axios.get(`https://inv.nadeko.net/api/v1/search?q=${encodeURIComponent(query)}&type=video`,{timeout:15000});
   const v=res.data?.[0];
   if(v)video={url:'https://youtube.com/watch?v='+v.videoId,title:v.title,thumbnail:v.videoThumbnails?.[0]?.url};
  }catch(e){console.log('invidious:',e.message)}
  if(!video)return reply('❌ Song not found. Try artist + song name.');
  let audioUrl=await packageAudio(video.url);
  if(!audioUrl){
   const apis=[
    `https://apis.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(video.url)}`,
    `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(video.url)}`,
    `https://adeel-xtech-api.onrender.com/api/ytmp3?url=${encodeURIComponent(video.url)}`
   ];
   for(const api of apis){
    try{
     const dl=await axios.get(api,{timeout:60000});
     audioUrl=findDeep(dl.data);
     if(audioUrl)break;
    }catch(e){console.log('song api:',e.response?.status||e.message)}
   }
  }
  if(!audioUrl)return reply('Weak connection, try again later');
  if(video.thumbnail){
   await sock.sendMessage(from,{
    image:{url:video.thumbnail},
    caption:`╭─「 DA-LICCO MD 👑 」\n│ 🎵 *${video.title}*\n╰────────────────\n> Powered by DA-LICCO MD`
   },{quoted:m}).catch(()=>{});
  }
  await sock.sendMessage(from,{
   audio:{url:audioUrl},
   mimetype:'audio/mpeg',
   fileName:String(video.title).replace(/[^\w\s-]/g,'').trim()+'.mp3'
  },{quoted:m});
 }
};
