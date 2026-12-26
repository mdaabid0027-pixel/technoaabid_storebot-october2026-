/*CMD
  command: /viewStock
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
  command: /viewStock
  folder: Admin Panel
*/

let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];

if (!adminList.map(Number).includes(user.telegramid)) {
  return Api.sendMessage({
    text: "⚠️ Only admin can view full stock with codes.",
    parse_mode: "HTML"
  });
}

function getStock(key) {
  let arr = Bot.getProperty(key);
  if (!arr || !Array.isArray(arr) || arr.length === 0) {
    return { count: 0, list: "— No stock —" };
  }
  let formatted = arr.map((c, i) => (i + 1) + ". <code>" + c + "</code>").join("\n");
  return { count: arr.length, list: formatted };
}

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

let msg = "<b>📦 FULL STOCK LIST</b>\n\n";

for (let eng of catalog) {
  msg += "<b>" + eng.title + "</b>\n\n";
  for (let g of eng.games) {
    msg += "<b>🎮 " + g.label + "</b>\n";
    for (let d of g.days) {
      let s = getStock(eng.key + "_" + g.key + "_" + d + "_stock");
      msg += d + "D (" + s.count + ")\n" + s.list + "\n\n";
    }
  }
}

Api.sendMessage({
  text: msg.trim(),
  parse_mode: "HTML"
});
