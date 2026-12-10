module.exports = {
  name: 'antivv',
  alias: ['anti-viewonce', 'antiviewonce'],
  category: 'owner',
  desc: 'Auto-forward all ViewOnce to bot itself',
  async execute({ reply, arg, settings, isOwner }) {
    if (!isOwner) return reply("❌ Only owner can use AntiVV 👑");

    // Make sure settings exists
    if (!settings) return reply("❌ Settings not loaded");

    if (arg === 'on') {
      settings.antivv = true;
      return reply("👀 *AntiVV ON ✅*\n\nAll ViewOnce will now be sent to BOT ITSELF.\n\nBot is public, so it won't spam owner DM.\nTo turn off: `.antivv off`");
    }
    if (arg === 'off') {
      settings.antivv = false;
      return reply("👀 *AntiVV OFF ❌*\n\nBack to manual `.vv` only.\nReply to a ViewOnce with `.vv` to see it.");
    }

    const status = settings.antivv ? "ON ✅" : "OFF ❌";
    return reply(`👀 *AntiVV is: ${status}*\n\n.antivv on - Auto-forward to bot itself\n.antivv off - Manual .vv only`);
  }
};
