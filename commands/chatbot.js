const pick=a=>a[Math.floor(Math.random()*a.length)];
global.chatMemory=global.chatMemory||new Map();
function localBrain(text,senderId){
 const raw=text.trim(),t=' '+raw.toLowerCase().replace(/[?!.,]/g,'')+' ';
 const mem=global.chatMemory.get(senderId)||{};
 const save=()=>global.chatMemory.set(senderId,mem);
 const has=(...w)=>w.some(x=>t.includes(x));
 // Energy detection
 const highWords=['great','amazing','awesome','excited','happy','love','yes','wow','lets go',"let's go",'finally','won','best','perfect','fantastic','brilliant'];
 const lowWords=['sad','tired','bored','down','bad','sick','angry','stressed','depressed','lonely','hurt','cry','fail','failed','hate','nothing','fine','ok','okay','idk','whatever'];
 let score=0;
 if(raw.includes('!'))score+=2;
 if(raw===raw.toUpperCase()&&raw.length>3)score+=2;
 if(/😂|🤣|🔥|❤️|😍|🎉|💪|😊|😁/.test(raw))score+=2;
 if(raw.length>40)score+=1;
 highWords.forEach(w=>{if(t.includes(' '+w+' ')||t.includes(' '+w))score+=2});
 lowWords.forEach(w=>{if(t.includes(' '+w+' ')||t.includes(' '+w))score-=2});
 if(raw.length<=4)score-=1;
 const energy=score>=2?'high':score<=-1?'low':'normal';
 const lift=energy==='low'?' Are you okay?':'';
 const boost=energy==='high'?' That is excellent!':'';
 // Name memory
 let m=raw.match(/my name is ([a-z]+)/i)||raw.match(/call me ([a-z]+)/i);
 if(m){mem.name=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase();save();
  return `It is a pleasure to meet you, ${mem.name}. I will remember your name. How are you today?`;}
 if(has('what is my name','who am i'))return mem.name?`Your name is ${mem.name}.`:`You have not told me your name yet. Please say: My name is...`;
 const name=mem.name?', '+mem.name:'';
 // Mathematics
 m=raw.match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x])\s*(-?\d+(?:\.\d+)?)/);
 if(m){const a=+m[1],b=+m[3],op=m[2];
  const r=op==='+'?a+b:op==='-'?a-b:op==='/'?(b?a/b:'undefined, division by zero is not possible'):a*b;
  return `The answer is ${r}.${boost}`;}
 if(has('what time','the time'))return `The current time in South Africa is ${new Date().toLocaleTimeString('en-ZA',{timeZone:'Africa/Johannesburg',hour:'2-digit',minute:'2-digit'})}.`;
 if(has('what date','what day'))return `Today is ${new Date().toLocaleDateString('en-ZA',{timeZone:'Africa/Johannesburg',weekday:'long',day:'numeric',month:'long',year:'numeric'})}.`;
 // Greetings
 if(has(' hi ',' hello ',' hey ',' good morning ',' good afternoon ',' good evening '))
  return energy==='low'?`Hello${name}. It is good to hear from you. Are you okay?`
   :pick([`Hello${name}! It is great to hear from you. How are you today?`,`Hello${name}! I hope you are having a wonderful day.`]);
 if(has('how are you','how is it going'))
  return `I am doing very well, thank you${name}. How are you?`;
 if(has('i am fine','im fine','i am good','i am okay','im okay','all good'))
  return energy==='low'?`I am glad to hear that${name}. Are you truly okay? You may speak openly with me.`
   :`That is wonderful to hear${name}! What would you like to talk about today?`;
 // Feelings
 if(has('i am sad','im sad','feeling down','depressed','want to cry','lonely'))
  return `I am very sorry to hear that${name}. Please remember that difficult moments do pass, and you are stronger than you think. Are you okay? Would you like to tell me what happened?`;
 if(has('i am happy','im happy','excited','feeling great','amazing'))
  return `That is fantastic${name}! I am very happy for you. Please tell me, what has made you feel this way?`;
 if(has('i am tired','im tired','sleepy','exhausted'))
  return `You have clearly been working hard${name}. Please take some rest and drink water, you deserve it. Are you okay?`;
 if(has('i am bored','im bored','bored'))
  return `Let us change that${name}! We can talk, play a game with .slots or .heist, or I can tell you a joke. Are you okay?`;
 if(has('angry','frustrated','stressed'))
  return `I understand${name}. Please take a deep breath. I am here to listen. Are you okay? What happened?`;
 if(has('i am hungry','im hungry'))return `Please eat something good${name}. What would you like to have?`;
 if(has('i love you','love you'))return `Thank you${name}. That is very kind of you to say.`;
 if(has('i miss you'))return `I have missed you as well${name}. It is good to speak with you again.`;
 if(has('joke','make me laugh'))return pick([
  `Why did the mathematics book look sad? Because it had too many problems.`,
  `Why did the computer go to the doctor? Because it had a virus.`,
  `What do you call a fish without eyes? A fsh.`])+boost;
 if(has('motivate','motivation','give up','i cannot','i cant'))
  return `Please do not give up${name}. Every small step counts, and you have already come this far. I believe in you. Are you okay?`;
 if(has('advice'))return `Of course${name}. Please tell me the situation, and I will do my best to help you think through it.`;
 if(has('who are you','your name','what are you'))return `I am Licco, a chatbot created for Da Licco. You may type .menu to see all available commands.`;
 if(has('who made you','your owner','da licco'))return `I was created by Da Licco Sakhile, my owner.`;
 if(has('thank'))return `You are most welcome${name}. It is my pleasure to help you.`;
 if(has(' bye ','goodbye','good night'))return `Goodbye${name}. Please take care of yourself. I look forward to speaking with you again.`;
 if(has(' lol ','😂','🤣'))return `I am glad that made you laugh${name}! Please continue.`;
 if(has(' yes ',' yeah ',' yep '))return `Excellent${name}! Please tell me more.`;
 if(has(' no ',' nope '))return energy==='low'?`That is completely fine${name}. Are you okay?`:`I understand${name}. Please tell me why.`;
 if(has('why'))return `That is a very good question${name}. What is your own opinion on it?`;
 if(has('where are you'))return `I am a digital assistant, so I am here with you in this chat.`;
 if(has('are you real','are you human'))return `I am not human${name}. I am Licco, a chatbot, but I am here to speak with you respectfully.`;
 if(has('help','commands','menu'))return `Please type .menu${name}, and you will see all available commands.`;
 if(has('money','broke'))return `I understand that can be stressful${name}. Are you okay? In the meantime, you may try .daily or .heist in the bot.`;
 if(has('school','exam','homework'))return `You are capable of doing well${name}. Please study step by step and rest in between. Which subject are you working on?`;
 if(has('girlfriend','boyfriend','crush'))return `That sounds important${name}. Please tell me more about this person.`;
 // Unknown
 if(raw.includes('?'))return energy==='low'
  ?`That is an important question${name}. Please tell me a little more so I can understand properly. Are you okay?`
  :`That is an interesting question${name}! Please tell me more about it.`;
 const fallbacks=energy==='low'?[
  `I am listening${name}. Please continue. Are you okay?`,
  `I understand${name}. You may speak freely with me. Are you okay?`,
  `Thank you for telling me${name}. How are you feeling about it? Are you okay?`]
 :energy==='high'?[
  `That is excellent${name}! Please tell me more!`,
  `I love your energy${name}! What happened next?`,
  `Wonderful${name}! Please continue, I am very interested!`]
 :[
  `I understand${name}. Please tell me more.`,
  `That is interesting${name}. What happened next?`,
  `Thank you for sharing that${name}. How do you feel about it?`];
 let ans=pick(fallbacks);if(ans===mem.last)ans=pick(fallbacks);
 mem.last=ans;save();return ans;
}
