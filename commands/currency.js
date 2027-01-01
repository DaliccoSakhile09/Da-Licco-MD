const axios=require('axios');

module.exports={
 name:'currency',
 alias:['convert','exchange','fx'],
 category:'tools',
 desc:'Currency converter',
 async execute({reply,args}){
  const amount=parseFloat(args[1]);
  const from=(args[2]||'USD').toUpperCase();
  const to=(args[3]||'ZAR').toUpperCase();
  if(!amount||amount<=0){
   return reply('╭─「 DA-LICCO MD 👑 」\n│ 💱 *CURRENCY*\n│ Usage: .currency 100 USD ZAR\n│ Example: .currency 500 ZAR USD\n╰────────────────\n> Powered by DA-LICCO MD');
  }
  try{
   const r=await axios.get(`https://api.frankfurter.app/latest?amount=${amount}&from=${from}&to=${to}`,{timeout:20000});
   const result=r.data?.rates?.[to];
   if(result===undefined)throw new Error('bad currency');
   await reply(`╭─「 DA-LICCO MD 👑 」\n│ 💱 *CURRENCY*\n│ ${amount.toLocaleString()} ${from}\n│ = ${Number(result).toLocaleString(undefined,{maximumFractionDigits:2})} ${to}\n│ 📅 Rate date: ${r.data.date}\n╰────────────────\n> Powered by DA-LICCO MD`);
  }catch(e){
   console.log('currency error:',e.message);
   await reply('❌ Invalid currency code. Example: USD, ZAR, EUR, GBP, KES, NGN');
  }
 }
};
