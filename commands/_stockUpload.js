/*CMD
  command: /stockUpload
  help: stock add cammand
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: /stockaimai, /stocksnakeengine, /stockkosengine, /stockboltengine, /stockshinigami
  group: 
CMD*/

/*CMD
command: /stockAimAI
aliases: /stockSnakeEngine, /stockKosEngine, /stockBoltEngine, /stockShinigami
*/

let cmd = message.trim().toLowerCase();

let engine = "aimai";
if (cmd.includes("snake")) engine = "snake";
else if (cmd.includes("kos")) engine = "kos";
else if (cmd.includes("bolt")) engine = "bolt";
else if (cmd.includes("shinigami")) engine = "shinigami";

User.setProperty("stock_engine", engine, "string");

// Shinigami mein sirf Carrom hota hai
if (engine == "shinigami") {
  return Api.sendMessage({
    text: "Select Game:",
    reply_markup: {
      inline_keyboard: [
        [{ text: "🎯 Carrom", callback_data: "/stockGame carrom" }]
      ]
    }
  });
}

// Baaki sabhi engines (Snake, Kos, Bolt, AimAI) ke liye 8BP aur Carrom
Api.sendMessage({
  text: "Select Game:",
  reply_markup: {
    inline_keyboard: [
      [{ text: "🎱 8 Ball Pool", callback_data: "/stockGame 8bp" }],
      [{ text: "🎯 Carrom", callback_data: "/stockGame carrom" }]
    ]
  }
});
