/*CMD
  command: /viewPrices
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
command: /viewPrices
*/

let catalog = [
  {
    title: "🐍 Snake Engine",
    key: "snake",
    games: [
      { label: "8BP", key: "8bp", days: [3, 10, 30, 90] },
      { label: "Carrom", key: "carrom", days: [3, 10, 30, 90] },
      { label: "Soccer", key: "soccer", days: [3, 10, 30, 90] }
    ]
  },
  {
    title: "🚀 Kos Engine",
    key: "kos",
    games: [
      { label: "8BP", key: "8bp", days: [1, 7, 15, 30] },
      { label: "Carrom", key: "carrom", days: [1, 7, 15, 30] }
    ]
  },
  {
    title: "⚡ Bolt Engine",
    key: "bolt",
    games: [
      { label: "8BP", key: "8bp", days: [1, 3, 7, 15, 30] },
      { label: "Carrom", key: "carrom", days: [1, 3, 7, 15, 30, 90] }
    ]
  },
  {
    title: "🤖 AimAI",
    key: "aimai",
    games: [
      { label: "8BP", key: "8bp", days: [1, 3, 7, 15, 30, 90] },
      { label: "Carrom", key: "carrom", days: [1, 3, 7, 15, 30, 90] }
    ]
  },
  {
    title: "🥷 Shinigami Engine",
    key: "shinigami",
    games: [
      { label: "Carrom", key: "carrom", days: [1, 3, 7, 15, 30, 90] }
    ]
  }
];

let msg = "📊 <b>PRICE LIST</b>\n\n";

for (let eng of catalog) {
  msg += "<b>" + eng.title + "</b>\n";
  for (let g of eng.games) {
    for (let d of g.days) {
      let key = eng.key + "_" + g.key + "_" + d + "_price";
      let price = Bot.getProperty(key) || 0;
      msg += g.label + " | " + d + " Days = ₹" + price + "\n";
    }
    msg += "\n";
  }
}

Api.sendMessage({
  text: msg.trim(),
  parse_mode: "HTML"
});
