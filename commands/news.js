const axios=require('axios');
function decode(text=''){
 return String(text).replace(/<!\[CDATA\[|\]\]>/g,'')
  .replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n))
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
  .replace(/<[^>]*>/g,'').trim();
}
module.exports={
 name:'news',
 alias:['sanews','sanew'],
 category:'search',
 desc:'SA news',
 async execute({reply,args}){
  const q=args.slice(1).join(' ').trim()||'South Africa';
  const searchQ=/south africa|\bsa\b/i.test(q)?q:`${q} South Africa`;
  const url='https://news.google.com/rss/search?q='+encodeURIComponent(searchQ)+'&hl=en-ZA&gl=ZA&ceid=ZA:en';
  try{
   const res=await axios.get(url,{timeout:15000,headers:{'User-Agent':'Mozilla/5.0 DaLicco-MD'}});
   const items=[...String(res.data).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match=>{
    const item=match[1];
    const source=decode(item.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1]);
    let title=decode(item.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
    if(source&&title.endsWith(' - '+source))title=title.slice(0,-(source.length+3));
    const link=decode(item.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
    const date=item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1];
    const when=date?new Date(date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
    return title?{title,source,link,when}:null;
   }).filter(Boolean).slice(0,5);
   if(!items.length)return reply(`❌ No news found for "${q}"`);
   const lines=items.map((n,i)=>`│ ${i+1}. *${n.title}*\n│ 🗞️ ${n.source||'News'}${n.when?' • '+n.when:''}\n│ ${n.link}`);
   await reply(`╭─「 DA-LICCO MD 👑 」\n│ 📰 *SA NEWS*\n│ 🔍 ${q}\n${lines.join('\n│\n')}\n╰────────────────\n> Powered by DA-LICCO MD`);
  }catch(e){
   console.log('news:',e.response?.status||e.message);
   await reply('Weak connection, try again later');
  }
 }
};
