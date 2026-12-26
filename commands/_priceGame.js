/*CMD
  command: /priceGame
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
command: /priceGame
*/

let game = (params || "").toLowerCase().replace(/\s+/g, "");
User.setProperty("price_game", game, "string");

let engine = User.getProperty("price_engine");
let days = [];

if (engine == "snake") {
  days = [3, 10, 30, 90];
} else if (engine == "kos") {
  days = [1, 7, 15, 30];
} else if (engine == "bolt") {
  days = (game == "8bp") ? [1, 3, 7, 15, 30] : [1, 3, 7, 15, 30, 90];
} else if (engine == "aimai" || engine == "shinigami") {
  days = [1, 3, 7, 15, 30, 90];
}

let keyboard = [];
for (let i = 0; i < days.length; i += 2) {
  let row = [
    {
      text: days[i] + " Day" + (days[i] > 1 ? "s" : ""),
      callback_data: "/priceDuration " + days[i]
    }
  ];
  if (days[i + 1]) {
    row.push({
      text: days[i + 1] + " Days",
      callback_data: "/priceDuration " + days[i + 1]
    });
  }
  keyboard.push(row);
}

Api.sendMessage({
  text: "Select Duration:",
  reply_markup: { inline_keyboard: keyboard }
});
