module.exports = {
  name: 'g4s',
  description: 'Rob a G4S cash van - BIG MONEY',
  async run(sock, m, args, db) {
    let sender = m.sender
    let user = db[sender]
    if (!user) user = db[sender] = { balance: 0, lastG4S: 0 }

    // Cooldown - 15 minutes
    let cooldown = 15 * 60 * 1000 // 15 minutes
    let now = Date.now()
    if (now - (user.lastG4S || 0) < cooldown) {
      let left = Math.ceil((cooldown - (now - user.lastG4S)) / 60000)
      return sock.sendMessage(m.chat, { text: `⏳ Chill! You just hit a G4S van.\nWait ${left} minutes before you try again.\n\nSAPS is still looking for you 👀` }, { quoted: m })
    }

    user.lastG4S = now

    let vans = ['Pretoria CBD', 'Centurion Mall', 'Menlyn', 'Hatfield', 'Sunnyside']
    let place = vans[Math.floor(Math.random() * vans.length)]

    // Only 25% chance to win because it's 25K
    let success = Math.random() < 0.25

    if (success) {
      // Fixed R25,000
      let win = 25000
      user.balance += win

      await sock.sendMessage(m.chat, { text: `🚚💰 *G4S HEIST SUCCESS!* 💰🚚\n\nYou and the boys blocked the G4S van in ${place}!\n\nGuards ran away, you took the cash boxes!\n\n💰 Stolen: R${win}\n💼 Balance: R${user.balance}\n\nYou rich now 😈🔥` }, { quoted: m })

    } else {
      // FAILED - SAPS caught you or van escaped
      let failType = Math.floor(Math.random() * 2)
      let lost = Math.floor(Math.random() * 1500) + 500

      // Don't go below 0
      if (user.balance < lost) lost = user.balance
      user.balance -= lost

      if (failType === 0) {
        await sock.sendMessage(m.chat, { text: `🚨 *G4S HEIST FAILED!* 🚨\n\nSAPS pulled up in ${place} before you could open the van!\nYou ran but they took R${lost} from you.\n\n💼 Balance: R${user.balance}\n\nTry again in 15 minutes.` }, { quoted: m })
      } else {
        await sock.sendMessage(m.chat, { text: `🚚💨 *G4S HEIST FAILED!* 💨\n\nThe G4S driver drove off in ${place}! Van escaped!\nYou wasted R${lost} on petrol and masks 😭\n\n💼 Balance: R${user.balance}\n\nTry again in 15 minutes.` }, { quoted: m })
      }
    }
  }
}
