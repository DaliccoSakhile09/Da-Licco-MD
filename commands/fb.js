const axios=require('axios');

function findDeep(obj,seen=new Set()){
 if(!obj)return null;
 if(typeof obj==='string'){
  return obj.startsWith('http')&&!/\.(jpg|jpeg|png|webp)(\?|$)/i.test(obj)?obj:null;
 }
 if(typeof obj!=='object'||seen.has(obj))return null;
 seen.add(obj);
 for(const k of ['hd','sd','download','video','url','link','result','data']){
  if(obj[k]){const f=findDeep(obj[k],seen);if(f)return f}
 }
 for(const v of Object.values(obj)){const f=findDeep(v,seen);if(f)return f}
 return null;
}
function findTitle(data){
 return data?.result?.title||data?.title||data?.data?.title||null;
}
async function packageVideo(url){
 try{
  const {alldl}=require('rahad-all-downloader-v2');
  const r=await alldl.fb(url);
  console.log('rahad fb:',JSON.stringify(r).slice(0,500));
  const found=findDeep(r);
  if(found)return{videoUrl:found,title:findTitle(r)};
 }catch(e){console.log('rahad fb:',e.message)}
 try{
  const {fbdown}=require('btch-downloader');
  const r=await fbdown(url);
  console.log('btch fb:',JSON.stringify(r).slice(0,500));
  const found=findDeep(r);
  if(found)return{videoUrl:found,title:findTitle(r)};
 }catch(e){console.log('btch fb:',e.message)}
 return null;
}

module.exports={
 name:'fb',
 alias:['facebook','fbdl','fbvideo'],
 category:'download',
 desc:'Facebook video',
 async execute({sock,from,reply,args,m}){
  const url=args.slice(1).join(' ').trim();
  if(!url)return reply('❌ Usage: .fb https://www.facebook.com/share/v/...');
  if(!/(facebook\.com|fb\.watch|fb\.com)/i.test(url))return reply('❌ That is not a Facebook link');
  let videoUrl=null,title='Facebook Video';
  const pkg=await packageVideo(url);
  if(pkg){videoUrl=pkg.videoUrl;title=pkg.title||title}
  if(!videoUrl){
   const apis=[
    `https://api.giftedtech.co.ke/api/download/fbdl?apikey=gifted&url=${encodeURIComponent(url)}`,
    `https://adeel-xtech-api.onrender.com/api/fbdl?url=${encodeURIComponent(url)}`,
    `https://freeapi.pro/api/alldl?url=${encodeURIComponent(url)}`
   ];
   for(let i=0;i<apis.length;i++){
    try{
     const res=await axios.get(apis[i],{timeout:45000});
     videoUrl=findDeep(res.data);
     if(videoUrl){title=findTitle(res.data)||title;break}
    }catch(e){console.log(`fb api ${i+1}:`,e.response?.status||e.message)}
   }
  }
  if(!videoUrl)return reply('❌ Facebook download failed. Video may be private, try public video/reel.');
  const caption=`╭─「 DA-LICCO MD 👑 」\n│ 📹 *${String(title).slice(0,120)}*\n╰────────────────\n> Powered by DA-LICCO MD`;
  try{
   const vid=await axios.get(videoUrl,{
    responseType:'arraybuffer',timeout:120000,
    maxContentLength:64*1024*1024,maxBodyLength:64*1024*1024,
    headers:{'User-Agent':'Mozilla/5.0'}
   });
   const buffer=Buffer.from(vid.data);
   if(buffer.length<10000)throw new Error('Video too small');
   await sock.sendMessage(from,{video:buffer,caption,mimetype:'video/mp4'},{quoted:m});
  }catch(e){
   console.log('fb buffer:',e.message);
   try{
    await sock.sendMessage(from,{video:{url:videoUrl},caption,mimetype:'video/mp4'},{quoted:m});
   }catch{
    await reply('❌ Video found but too big to send. Try shorter video.');
   }
  }
 }
};
