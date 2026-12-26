/*CMD
  command: /managePrices
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: /pricesnakeengine, /pricekosengine, /priceboltengine, /priceaimai, /priceshinigami
  group: 
CMD*/

/*CMD
command: /managePrices
aliases: /priceSnakeEngine, /priceKosEngine, /priceBoltEngine, /priceAimAI, /priceShinigami
folder: Admin Panel
*/

let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];
if (!adminList.map(Number).includes(user.telegramid)) {
  return Bot.sendMessage("❌ Only admin allowed.");
}

let cmd = (message || "").trim().toLowerCase();
let p = (params || "").trim().toLowerCase();

// Engine check
let engine = p;
if (!engine) {
  if (cmd.includes("snake")) engine = "snake";
  else if (cmd.includes("kos")) engine = "kos";
  else if (cmd.includes("bolt")) engine = "bolt";
  else if (cmd.includes("aimai")) engine = "aimai";
  else if (cmd.includes("shinigami")) engine = "shinigami";
}

// Har engine ki exact keys
let engineKeys = {
  snake: [
    "snake_8bp_3", "snake_8bp_10", "snake_8bp_30", "snake_8bp_90",
    "snake_carrom_3", "snake_carrom_10", "snake_carrom_30", "snake_carrom_90"
  ],
  kos: [
    "kos_8bp_1", "kos_8bp_7", "kos_8bp_15", "kos_8bp_30",
    "kos_carrom_1", "kos_carrom_7", "kos_carrom_15", "kos_carrom_30"
  ],
  bolt: [
    "bolt_8bp_1", "bolt_8bp_3", "bolt_8bp_7", "bolt_8bp_15", "bolt_8bp_30",
    "bolt_carrom_1", "bolt_carrom_3", "bolt_carrom_7", "bolt_carrom_15", "bolt_carrom_30", "bolt_carrom_90"
  ],
  aimai: [
    "aimai_8bp_1", "aimai_8bp_3", "aimai_8bp_7", "aimai_8bp_15", "aimai_8bp_30", "aimai_8bp_90",
    "aimai_carrom_1", "aimai_carrom_3", "aimai_carrom_7", "aimai_carrom_15", "aimai_carrom_30", "aimai_carrom_90"
  ],
  shinigami: [
    "shinigami_carrom_1", "shinigami_carrom_3", "shinigami_carrom_7", "shinigami_carrom_15", "shinigami_carrom_30", "shinigami_carrom_90"
  ]
};

// Step 2: Agar engine select ho gaya hai toh Old Prices + XX Grid dikhao
if (engine && engineKeys[engine]) {
  let keys = engineKeys[engine];

  // 1. Old Prices show karo
  let oldText = keys.map(k => {
    let val = Bot.getProperty(k + "_price");
    return k + "=" + (val !== undefined && val !== null ? val : 0);
  }).join("\n");

  Api.sendMessage({
    parse_mode: "HTML",
    text:
      "📋 <b>CURRENT USER PRICES (" + engine.toUpperCase() + ")</b>\n\n" +
      "<pre>" + oldText + "</pre>"
  });

  // 2. XX Grid bhejo copy-paste ke liye
  let gridText = keys.map(k => k + "=XX").join("\n");

  Api.sendMessage({
    parse_mode: "HTML",
    text:
      "💲 <b>Send New User Price Grid</b>\n\n" +
      "Jiska price change karna hai usmein <code>XX</code> hata kar rate likhein (jiska <code>XX</code> rahega uska old price nahi badlega):\n\n" +
      "<pre>" + gridText + "</pre>"
  });

  return Bot.runCommand("userPriceGridInput");
}

// Step 1: Engine Selection Menu (Colorful Buttons)
Api.sendMessage({
  text: "💲 <b>Select Engine to Set User Prices:</b>",
  parse_mode: "HTML",
  reply_markup: {
    inline_keyboard: [
      [
        { text: "🐍 Snake Engine", callback_data: "/managePrices snake", style: "success" },
        { text: "🚀 Kos Engine", callback_data: "/managePrices kos", style: "primary" }
      ],
      [
        { text: "⚡ Bolt Engine", callback_data: "/managePrices bolt", style: "success" },
        { text: "🤖 AimAI", callback_data: "/managePrices aimai", style: "primary" }
      ],
      [
        { text: "🥷 Shinigami", callback_data: "/managePrices shinigami", style: "danger" }
      ]
    ]
  }
});
