/*CMD
  command: /prices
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
  command: /prices
*/

let uid = user.telegramid.toString();
let teamList = Bot.getProperty("team_list") || [];
let isReseller = teamList.map(String).includes(uid);
let grid = Bot.getProperty(uid + "_grid") || {};

function price(engine, game, days) {
  let resellerKey = engine + "_" + game + "_" + days;
  if (isReseller && grid[resellerKey] !== undefined) {
    return grid[resellerKey];
  }
  return Bot.getProperty(resellerKey + "_price") || "0";
}

let catalog = [
  {
    title: "🐍 Snake Engine",
    key: "snake",
    games: [
      { label: "8BP", key: "8bp", days: ["3", "10", "30", "90"] },
      { label: "Carrom", key: "carrom", days: ["3", "10", "30", "90"] }
    ]
  },
  {
    title: "🚀 Kos Engine",
    key: "kos",
    games: [
      { label: "8BP", key: "8bp", days: ["1", "7", "15", "30"] },
      { label: "Carrom", key: "carrom", days: ["1", "7", "15", "30"] }
    ]
  },
  {
    title: "⚡ Bolt Engine",
    key: "bolt",
    games: [
      { label: "8BP", key: "8bp", days: ["1", "3", "7", "15", "30"] },
      { label: "Carrom", key: "carrom", days: ["1", "3", "7", "15", "30", "90"] }
    ]
  },
  {
    title: "🤖 AimAI",
    key: "aimai",
    games: [
      { label: "8BP", key: "8bp", days: ["1", "3", "7", "15", "30", "90"] },
      { label: "Carrom", key: "carrom", days: ["1", "3", "7", "15", "30", "90"] }
    ]
  },
  {
    title: "🥷 Shinigami Engine",
    key: "shinigami",
    games: [
      { label: "Carrom", key: "carrom", days: ["1", "7", "15", "30"] }
    ]
  }
];

let text = "💰 Current Price List:\n\n";

for (let eng of catalog) {
  text += eng.title + ":\n\n";
  for (let g of eng.games) {
    text += "🎮 " + g.label + ":\n";
    for (let d of g.days) {
      text += "  • " + d + "-day: ₹" + price(eng.key, g.key, d) + "\n";
    }
    text += "\n";
  }
}

Api.sendMessage({
  text: text.trim()
});
