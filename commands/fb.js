const axios=require('axios');
function findVideo(data){
 const candidates=[
  data?.result?.hd,data?.result?.sd,data?.result?.download,data?.result?.video,
  data?.result?.url,data?.result?.link,data?.hd,data?.sd,data?.download,
  data?.video,data?.url,data?.link,data?.data?.hd,data?.data?.sd,
  data?.data?.video,data?.data?.url,data?.result?.[0]?.url,data?.data?.[0]?.url
 ];
 return candidates.find(u=>typeof u==='string'&&u.startsWith('http')&&
  !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(u))||null;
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
  const apis=[
   `https://api.giftedtech.co.ke/api/download/fbdl?apikey=gifted&url=${encodeURIComponent(url)}`,
   `https://adeel-xtech-api.onrender.com/api/fbdl?url=${encodeURIComponent(url)}`,
   `https://freeapi.pro/api/alldl?url=${encodeURIComponent(url)}`
  ];
  let videoUrl=null,title='Facebook Video';
  for(let i=0;i<apis.length;i++){
   try{
    const res=await axios.get(apis[i],{timeout:45000});
    videoUrl=findVideo(res.data);
    if(videoUrl){
     title=res.data?.result?.title||res.data?.title||res.data?.data?.title||title;
     break;
    }
   }catch(e){console.log(`fb api ${i+1}:`,e.response?.status||e.message)}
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
