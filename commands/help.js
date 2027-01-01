module.exports={
 name:'help',
 alias:['helps','support','contact'],
 category:'tools',
 desc:'Contact owner',
 async execute({reply,OWNER}){
  await reply(
`╭─「 DA-LICCO MD 👑 」
│ 🆘 *NEED HELP?*
│ 👑 Owner: Da Licco Sakhile
│ 📱 Number: +${OWNER}
│ 🔗 wa.me/${OWNER}
│ 📍 Richards Bay, KZN
│
│ ⚠️ *DELAYS*
│ Owner is busy, reply may take time.
│ Send ONE message, don't spam.
│
│ 🙏 *THANK YOU*
│ Thanks for your support!
│ Thanks for using DA-LICCO MD,
│ we appreciate you bro 👑
╰────────────────
> Powered by DA-LICCO MD`
  );
 }
};
