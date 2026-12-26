/*CMD
  command: Check Stock
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 📦 check stock, check stock, 🐍 snake engine stock, 🚀 kos engine stock, ⚡ bolt engine stock, 🤖 aimai stock, ⚡ shinigami stock
  group: 
CMD*/

/*CMD
command: 📦 Check Stock
aliases: Check Stock, 🐍 Snake Engine Stock, 🚀 Kos Engine Stock, ⚡ Bolt Engine Stock, 🤖 AimAI Stock, ⚡ Shinigami Stock
*/

let cmd = (message || "").trim();

function countStock(key) {
  let arr = Bot.getProperty(key);
  return Array.isArray(arr) ? arr.length : 0;
}

// Engine configurations
let engines = {
  "🐍 Snake Engine Stock": {
    title: "🐍 Snake Engine Stock:",
    prefix: "snake",
    games: [
      { name: "🎱 8 Ball Pool", key: "8bp", days: ["3", "10", "30", "90"] },
      { name: "🎯 Carrom", key: "carrom", days: ["3", "10", "30", "90"] }
    ]
  },
  "🚀 Kos Engine Stock": {
    title: "🚀 Kos Engine Stock:",
    prefix: "kos",
    games: [
      { name: "🎱 8 Ball Pool", key: "8bp", days: ["1", "7", "15", "30"] },
      { name: "🎯 Carrom", key: "carrom", days: ["1", "7", "15", "30"] }
    ]
  },
  "⚡ Bolt Engine Stock": {
    title: "⚡ Bolt Engine Stock:",
    prefix: "bolt",
    games: [
      { name: "🎱 8 Ball Pool", key: "8bp", days: ["1", "3", "7", "15", "30"] },
      { name: "🎯 Carrom", key: "carrom", days: ["1", "3", "7", "15", "30", "90"] }
    ]
  },
  "🤖 AimAI Stock": {
    title: "🤖 AimAI Stock:",
    prefix: "aimai",
    games: [
      { name: "🎱 8 Ball Pool", key: "8bp", days: ["1", "3", "7", "15", "30", "90"] },
      { name: "🎯 Carrom", key: "carrom", days: ["1", "3", "7", "15", "30", "90"] }
    ]
  },
  "⚡ Shinigami Stock": {
    title: "⚡ Shinigami Stock:",
    prefix: "shinigami",
    games: [
      { name: "🎯 Carrom", key: "carrom", days: ["1", "3", "7", "15", "30", "90"] }
    ]
  }
};

// Agar kisi engine ka button dabaya gaya hai
if (engines[cmd]) {
  let cfg = engines[cmd];
  let msg = cfg.title + "\n\n";

  for (let g of cfg.games) {
    msg += g.name + ":\n";
    for (let d of g.days) {
      let key = cfg.prefix + "_" + g.key + "_" + d + "_stock";
      msg += "• " + d + " Days ➜ " + countStock(key) + " keys\n";
    }
    msg += "\n";
  }

  return Api.sendMessage({ text: msg.trim() });
}

// Default: Reply Keyboard ke saath Engine Menu dikhao (No Inline)
Api.sendMessage({
  text: "📦 Select Engine to check stock:",
  reply_markup: {
    keyboard: [
      [
        { text: "🐍 Snake Engine Stock", style: "primary" },
        { text: "🚀 Kos Engine Stock", style: "danger" }
      ],
      [
        { text: "⚡ Bolt Engine Stock", style: "success" },
        { text: "🤖 AimAI Stock", style: "primary" }
      ],
      [
        { text: "⚡ Shinigami Stock", style: "primary" },
        { text: "🔙 Back", style: "danger" }
      ]
    ],
    resize_keyboard: true
  }
});
