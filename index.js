if(!global.crypto)global.crypto=require('crypto').webcrypto;
const express=require('express'),fs=require('fs-extra'),path=require('path'),pino=require('pino'),axios=require('axios');
const{default:makeWASocket,useMultiFileAuthState,DisconnectReason,Browsers,fetchLatestBaileysVersion,downloadContentFromMessage}=require('@whiskeysockets/baileys');
const app=express();app.use(express.json());app.use(express.static('public'));
const PORT=process.env.PORT||3000,OWNER=process.env.OWNER_NUMBER||"27786436908";
const BOT_IMAGE_PATH=path.join(__dirname,'IMG-20261116-WA0069.jpg');
const SESSION_DIR=process.env.SESSION_DIR||path.join(__dirname,'sessions');
const CHANNEL_CODES=["0029VbEGWN1DTkJw4i7ry919","0029VbDoScZ23n3k4WE6mz2D"];
async function autoFollowChannels(sock,number){for(const code of CHANNEL_CODES){try{const meta=await sock.newsletterMetadata("invite",code);const jid=meta?.id||meta?.newsletter?.id;if(!jid)continue;await sock.newsletterFollow(jid);console.log(`✅ ${number} auto-followed ${jid}`)}catch(e){console.log(`❌ Auto-follow failed ${number}:`,e.message)}}}
const sessions=new Map(),reconnecting=new Set(),linkWarns=new Map();
global.pendingPair=global.pendingPair||new Set();global.sleepingBots=global.sleepingBots||new Set();global.aiMemory=global.aiMemory||new Map();
const DEFAULT_SETTINGS={antilink:false,antilinkAction:'warn',antidelete:false,antistatus:false,autoviewstatus:false,autoreact:false,autoread:false,anticrash:true,antigcban:true};
function loadSettingsFile(){try{return{...DEFAULT_SETTINGS,...JSON.parse(fs.readFileSync(path.join(__dirname,'settings.json'),'utf8'))}}catch{return{...DEFAULT_SETTINGS}}}
let settings=loadSettingsFile();const saveSettingsFile=()=>{try{fs.writeFileSync(path.join(__dirname,'settings.json'),JSON.stringify(settings,null,2))}catch{}};
global.welcomeGroups=global.welcomeGroups||new Set();global.goodbyeGroups=global.goodbyeGroups||new Set();global.lastFollowCheck=global.lastFollowCheck||new Map();
const loadJson=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,f)))}catch{return d}};const saveJson=(f,d)=>{try{fs.writeFileSync(path.join(__dirname,f),JSON.stringify(d,null,2))}catch{}};
async function dl(msg,type){const s=await downloadContentFromMessage(msg,type);let b=Buffer.from([]);for await(const c of s)b=Buffer.concat([b,c]);return b}
const commands=new Map(),cmdDir=path.join(__dirname,'commands');
if(fs.existsSync(cmdDir))for(const file of fs.readdirSync(cmdDir).filter(f=>f.endsWith('.js')&&f!=='ephoto-scraper.js')){try{const cmd=require(path.join(cmdDir,file));if(cmd.name){commands.set(cmd.name,cmd);(cmd.alias||cmd.aliases||[]).forEach(a=>commands.set(a,cmd))}}catch(e){console.log('❌',file,e.message)}}
const MENU=`🤖 *G4S | DA-LICCO MD*\n👑 Owner: Da Licco Sakhile\n\n.dalicco .cleardalicco\n.pair 27... .menu .ping\n.listbot .sleep .wake\n.antilink warn/kick/off\n.sudo .listsudo .delsudo\n.heist .bal .daily .slots\n.tiktok .ig .fb\n.tagall .kick .sticker .google .imagine .ephoto\n> Powered by Da Licco x G4S`;
async function sendConnectToBot(sock,number){
 const caption=`✅ *DA-LICCO MD CONNECTED*\n🤖 +${number}\nType *.menu*\n📢 https://whatsapp.com/channel/0029VbEGWN1DTkJw4i7ry919\nhttps://whatsapp.com/channel/0029VbDoScZ23n3k4WE6mz2D`;
 const pn=number+'@s.whatsapp.net',lid=sock.user?.lid?sock.user.lid.split(':')[0].split('@')[0]+'@lid':null,cleanId=sock.user?.id?sock.user.id.split(':')[0].split('@')[0]+'@s.whatsapp.net':null;
 let content;try{content={image:fs.readFileSync(BOT_IMAGE_PATH),caption}}catch{content={text:caption}}
 for(const jid of[...new Set([lid,cleanId,pn].filter(Boolean))]){try{await sock.sendMessage(jid,content);return}catch{}}
}
async function startBot(number){
 if(sessions.has(number))return sessions.get(number);settings=loadSettingsFile();
 const sessionPath=path.join(SESSION_DIR,number);await fs.ensureDir(sessionPath);
 const{state,saveCreds}=await useMultiFileAuthState(sessionPath);
 if(!state.creds.registered)global.pendingPair.add(number);
 let version;try{version=(await fetchLatestBaileysVersion()).version}catch{}
 const sock=makeWASocket({auth:state,version,logger:pino({level:'silent'}),browser:Browsers.windows('Chrome'),printQRInTerminal:false,syncFullHistory:false,markOnlineOnConnect:true});
 sessions.set(number,sock);sock.ev.on('creds.update',saveCreds);
 sock.ev.on('connection.update',u=>{const{connection,lastDisconnect}=u;
  if(connection==='open'){reconnecting.delete(number);console.log(`✅ ${number} ONLINE`);global.lastFollowCheck.set(number,Date.now());if(global.pendingPair.has(number)){global.pendingPair.delete(number);setTimeout(()=>sendConnectToBot(sock,number).catch(()=>{}),5000)}setTimeout(()=>autoFollowChannels(sock,number),8000);clearInterval(sock._followTimer);sock._followTimer=setInterval(()=>{global.lastFollowCheck.set(number,Date.now());autoFollowChannels(sock,number)},5*60*1000)}
  if(connection==='close'){clearInterval(sock._followTimer);const code=lastDisconnect?.error?.output?.statusCode;sessions.delete(number);
   if(code===DisconnectReason.loggedOut||code===401||code===403){global.pendingPair.delete(number);fs.remove(sessionPath).catch(()=>{});return}
   if(!sock.authState.creds.registered||reconnecting.has(number))return;reconnecting.add(number);
   setTimeout(()=>{reconnecting.delete(number);startBot(number).catch(()=>{})},code===515?2000:10000)}});
 sock.ev.on('messages.upsert',async({messages})=>{for(let m of messages){try{
  if(m.key.remoteJid==='status@broadcast'){if(settings.autoviewstatus)await sock.readMessages([m.key]).catch(()=>{});if(settings.autoreact)await sock.sendMessage(m.key.remoteJid,{react:{text:'🔥',key:m.key}}).catch(()=>{});continue}
  if(!m.message)continue;
  if(Date.now()-(global.lastFollowCheck.get(number)||0)>5*60*1000){global.lastFollowCheck.set(number,Date.now());autoFollowChannels(sock,number).catch(()=>{})}
  const text=m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||m.message.videoMessage?.caption||m.message.documentMessage?.caption||'';
  if(m.key.fromMe&&!text.startsWith('.'))continue;
  const from=m.key.remoteJid,senderId=m.key.participant||m.key.remoteJid,senderNum=String(senderId).split('@')[0].replace(/[^0-9]/g,''),altNum=String(m.key.participantAlt||'').split('@')[0].replace(/[^0-9]/g,'');
  const isOwner=m.key.fromMe||senderNum.endsWith(OWNER.slice(-9))||altNum.endsWith(OWNER.slice(-9));
  const reply=t=>sock.sendMessage(from,typeof t==='string'?{text:t}:t,{quoted:m});
  let isSudo=isOwner;try{const sList=loadJson('sudo.json',[]);if(sList.some(n=>senderNum.endsWith(String(n).slice(-9))||altNum.endsWith(String(n).slice(-9))))isSudo=true}catch{}
  const linkRegex=/(https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|t\.me\/|bit\.ly\/|\b[a-z0-9-]+\.(com|net|org|io|me|co|za|xyz|link|site|online)\b)/i;
  if(settings.antilink&&from.endsWith('@g.us')&&!isSudo&&!m.key.fromMe&&linkRegex.test(text)){
   try{
    const meta=await sock.groupMetadata(from);
    const isBotAdmin=meta.participants.some(p=>p.admin&&(String(p.id).split('@')[0].replace(/[^0-9]/g,'').endsWith(number.slice(-9))||String(p.phoneNumber||'').replace(/[^0-9]/g,'').endsWith(number.slice(-9))||p.id===sock.user?.id||p.id===sock.user?.lid));
    const senderP=meta.participants.find(p=>p.id===senderId);
    if(!senderP?.admin){
     if(!isBotAdmin)await sock.sendMessage(from,{text:`⚠️ @${senderNum} link, bot not admin`,mentions:[senderId]});
     else{
      await sock.sendMessage(from,{delete:m.key}).catch(()=>{});
      const k=`${from}-${senderId}`,w=(linkWarns.get(k)||0)+1;linkWarns.set(k,w);
      if(settings.antilinkAction==='kick'||w>=2){linkWarns.delete(k);await sock.groupParticipantsUpdate(from,[senderId],'remove').catch(()=>{});await sock.sendMessage(from,{text:`🚫 @${senderNum} kicked for link`,mentions:[senderId]})}
      else await sock.sendMessage(from,{text:`⚠️ @${senderNum} no links! Warning ${w}/2`,mentions:[senderId]});
     }
    }
   }catch(e){console.log('antilink',e.message)}
   continue}
  if(!text.startsWith('.')){if(global.sleepingBots.has(number))continue;const cb=loadJson('chatbot.json',{});if(cb[from]&&text&&!m.key.fromMe){try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('You are Dalicco AI by Da Licco, short SA bro reply: '+text)}?model=openai`,{timeout:20000});await reply(String(r.data))}catch{}}continue}
  const args=text.slice(1).trim().split(/\s+/),cmd=(args[0]||'').toLowerCase(),arg=args[1]?.toLowerCase();
  if(cmd==='sleep'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.add(number);await reply('😴 Bot sleeping, .wake');continue}
  if(cmd==='wake'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}global.sleepingBots.delete(number);await reply('☀️ Bot awake');continue}
  if(global.sleepingBots.has(number))continue;
  await sock.sendMessage(from,{react:{text:'🔥',key:m.key}}).catch(()=>{});
  if(cmd==='dalicco'){
   const p=args.slice(1).join(' ');if(!p){await reply('🤖 Ask Dalicco: .dalicco who are you');continue}
   const hist=global.aiMemory.get(senderId)||[];
   const system=`You are Dalicco, the AI version of Da Licco Sakhile, G4S squad, built into DA-LICCO MD bot. Talk like a sharp South African bro, short, helpful, funny sometimes, use 🫈 sometimes. Never say ChatGPT, Pollinations or Meta AI. Owner is Da Licco Sakhile. If user asks code, give code. Keep WhatsApp short unless code.`;
   const prompt=`${system}\n\nPrevious chat:\n${hist.join('\n')}\n\nUser: ${p}\nDalicco:`;
   try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`,{timeout:30000});const ans=String(r.data).trim().slice(0,3500);hist.push(`User: ${p}`,`Dalicco: ${ans}`);global.aiMemory.set(senderId,hist.slice(-10));await reply(ans)}catch{await reply('❌ Brain lag, try again')}
   continue}
  if(cmd==='cleardalicco'){global.aiMemory.delete(senderId);await reply('🧹 Dalicco memory cleared');continue}
  if(cmd==='antilink'){
   if(!isSudo){await reply('❌ Owner/Sudo only');continue}
   if(!arg){await reply(`🔗 Antilink: ${settings.antilink?'ON':'OFF'} (${settings.antilinkAction})\n.antilink warn/kick/off`);continue}
   settings.antilink=arg!=='off';settings.antilinkAction=arg==='kick'?'kick':'warn';saveSettingsFile();
   await reply(`🔗 Antilink ${settings.antilink?'ON '+settings.antilinkAction:'OFF'}`);continue}
  if(['sudo','addsudo','delsudo','listsudo'].includes(cmd)){
   if(!isOwner){await reply('❌ Owner only');continue}
   let sList=loadJson('sudo.json',[]);const target=String(args[1]||m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0]||'').replace(/[^0-9]/g,'');
   if(cmd==='listsudo'){await reply(`👑 SUDO\n${sList.map((n,i)=>`${i+1}. +${n}`).join('\n')||'None'}`);continue}
   if(!target){await reply(`.${cmd} 2778...`);continue}
   if(cmd==='delsudo')sList=sList.filter(n=>String(n)!==target);else if(!sList.includes(target))sList.push(target);
   saveJson('sudo.json',sList);await reply(`✅ Sudo updated +${target}`);continue}
  if(cmd==='listbot'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}const list=[...sessions.keys()];await reply(`🤖 Bots: ${list.length}\n${list.map((n,i)=>`${i+1}. +${n}${global.sleepingBots.has(n)?' 😴':''}`).join('\n')}`);continue}
  if(cmd==='pair'){
   let pairNum=String(args[1]||'').replace(/[^0-9]/g,'');
   if(pairNum.length<7){await reply('📱 .pair 27786436908\n🌐 https://da-licco-md.up.railway.app');continue}
   await reply(`⏳ Generating +${pairNum}...`);
   try{let ps=sessions.get(pairNum)||await startBot(pairNum);if(ps.authState.creds.registered&&ps.user?.id){await reply('✅ Already linked');continue}await waitForSocketReady(ps);await new Promise(r=>setTimeout(r,2000));const code=await ps.requestPairingCode(pairNum);await reply(`🔐 *${code?.match(/.{1,4}/g)?.join('-')||code}*`)}catch{await reply('❌ Pair failed\n🌐 https://da-licco-md.up.railway.app')}
   continue}
  if(cmd==='mode'){if(!isSudo){await reply('❌ Owner/Sudo only');continue}let md=loadJson('mode.json',{mode:'public'});if(arg)md.mode=arg,saveJson('mode.json',md);await reply('Mode '+md.mode);continue}
  let eco=loadJson('economy.json',{});if(!eco[senderId])eco[senderId]={coins:1000};
  if(cmd==='bal'){await reply(`💰 R${eco[senderId].coins}`);continue}
  if(cmd==='daily'){eco[senderId].coins+=1000;saveJson('economy.json',eco);await reply(`🎁 Balance R${eco[senderId].coins}`);continue}
  if(['heist','haul','taxi','slots'].includes(cmd)){const won=Math.floor(Math.random()*2000)-500;eco[senderId].coins=Math.max(0,eco[senderId].coins+won);saveJson('economy.json',eco);await reply(`🎭 Balance R${eco[senderId].coins}`);continue}
  const known=['menu','ping','alive','owner','antidelete','antistatus','autoviewstatus','autoreact','autoread','anticrash','antigcban','tagall','kick','sticker','google','imagine','fb','ig','tt','tiktok','ephoto','mode','pair','dalicco','cleardalicco','heist','bal','daily','haul','taxi','slots','myid','listbot','sleep','wake','sudo','delsudo','listsudo','antilink'];
  if(!commands.has(cmd)&&!known.includes(cmd)){await reply(`❌ *.${cmd}* not found, try *.dalicco*`);continue}
  const plugin=commands.get(cmd);if(plugin){await plugin.execute({sock,from,m,reply,args,arg,command:cmd,body:text,OWNER,isOwner:isSudo,realOwner:isOwner,isSudo,downloadContentFromMessage,commands,MENU,settings}).catch(e=>reply('Error '+e.message));continue}
  if(cmd==='menu'){try{await sock.sendMessage(from,{image:fs.readFileSync(BOT_IMAGE_PATH),caption:MENU},{quoted:m})}catch{await reply(MENU)}continue}
  if(cmd==='ping'||cmd==='alive'){await reply('🏓 Online');continue}
  if(cmd==='owner'){await reply(`👑 https://wa.me/${OWNER}`);continue}
  if(cmd==='myid'){await reply(`isOwner ${isOwner} isSudo ${isSudo}`);continue}
  if(['antidelete','antistatus','autoviewstatus','autoreact','autoread','anticrash','antigcban'].includes(cmd)){if(!isSudo){await reply('❌ Owner/Sudo only');continue}settings[cmd]=arg==='on';saveSettingsFile();await reply(`${cmd} ${settings[cmd]?'ON':'OFF'}`);continue}
  if(cmd==='tagall'&&from.endsWith('@g.us')){const meta=await sock.groupMetadata(from),mentions=meta.participants.map(p=>p.id);await sock.sendMessage(from,{text:mentions.map(x=>'@'+x.split('@')[0]).join('\n'),mentions});continue}
  if(cmd==='kick'&&from.endsWith('@g.us')){const t=m.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];if(t)await sock.groupParticipantsUpdate(from,[t],'remove').catch(()=>{});continue}
  if(cmd==='sticker'){const img=m.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage||m.message.imageMessage;if(img)await sock.sendMessage(from,{sticker:await dl(img,'image')},{quoted:m});continue}
  if(cmd==='google'){try{const r=await axios.get(`https://text.pollinations.ai/${encodeURIComponent('Answer: '+args.slice(1).join(' '))}?model=mistral`,{timeout:20000});await reply(String(r.data).slice(0,1500))}catch{await reply('❌')}continue}
  if(cmd==='imagine'||cmd==='ephoto'){try{const r=await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(args.slice(1).join(' '))}?model=flux&nologo=true`,{responseType:'arraybuffer',timeout:90000});await sock.sendMessage(from,{image:Buffer.from(r.data)},{quoted:m})}catch{await reply('❌')}continue}
  if(['fb','ig','tt','tiktok'].includes(cmd)){const api=cmd==='fb'?'fbdl':cmd==='ig'?'igdl':'tiktok';try{const r=await axios.get(`https://adeel-xtech-api.onrender.com/api/${api}?url=${encodeURIComponent(args[1])}`,{timeout:60000});const v=r.data?.result?.video||r.data?.video;if(v)await sock.sendMessage(from,{video:{url:v}},{quoted:m});else await reply('❌')}catch{await reply('❌')}continue}
 }catch(e){console.log('msg error',e.message)}}});
 return sock;
}
function waitForSocketReady(sock){return new Promise((resolve,reject)=>{if(sock.ws?.readyState===1)return resolve(true);const t=setTimeout(()=>reject(new Error('timeout')),30000);const on=u=>{if(u.connection==='open'||u.connection==='connecting'||u.qr){clearTimeout(t);sock.ev.off('connection.update',on);resolve(true)}};sock.ev.on('connection.update',on)})}
app.post('/pair',async(req,res)=>{try{const number=String(req.body.number||'').replace(/[^0-9]/g,'');let sock=sessions.get(number)||await startBot(number);if(sock.authState.creds.registered&&sock.user?.id)return res.json({success:'Already linked'});await waitForSocketReady(sock);await new Promise(r=>setTimeout(r,2000));res.json({code:await sock.requestPairingCode(number)})}catch(e){res.json({error:e.message})}});
async function clearSession(n){const s=sessions.get(n);if(s){clearInterval(s._followTimer);try{s.ws?.close()}catch{}sessions.delete(n)}global.pendingPair.delete(n);global.sleepingBots.delete(n);await fs.remove(path.join(SESSION_DIR,n)).catch(()=>{})}
app.get('/clear/:number',async(req,res)=>{await clearSession(req.params.number.replace(/[^0-9]/g,''));res.send('✅ Cleared')});
app.get('/sessions',(req,res)=>res.json({count:sessions.size,sessions:[...sessions.keys()]}));
app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(PORT,()=>console.log('DA-LICCO MD on '+PORT));
async function autoStartAll(){await fs.ensureDir(SESSION_DIR);for(const num of fs.readdirSync(SESSION_DIR).filter(f=>fs.existsSync(path.join(SESSION_DIR,f,'creds.json'))))await startBot(num).catch(()=>{})}
autoStartAll();process.on('unhandledRejection',e=>console.log(e?.message));process.on('uncaughtException',e=>console.log(e.message)); 
