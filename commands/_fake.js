/*CMD
  command: /fake
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: /unfake all
  group: 
CMD*/

/*CMD
command: /fake
aliases: /unfake all
folder: Admin Panel
*/

let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];
if (!adminList.map(Number).includes(user.telegramid)) {
  return Bot.sendMessage("❌ Only admin allowed.");
}

let catalog = {
  snake: { "8bp": [3, 10, 30, 90], carrom: [3, 10, 30, 90], soccer: [3, 10, 30, 90] },
  kos: { "8bp": [1, 7, 15, 30], carrom: [1, 7, 15, 30] },
  bolt: { "8bp": [1, 3, 7, 15, 30], carrom: [1, 3, 7, 15, 30, 90] },
  aimai: { "8bp": [1, 3, 7, 15, 30, 90], carrom: [1, 3, 7, 15, 30, 90] },
  shinigami: { carrom: [1, 3, 7, 15, 30, 90] }
};

// Bots.Business ka built-in 'command' variable sabse exact hota hai
let triggeredCmd = (typeof command === "string" ? command : "").trim().toLowerCase();
let isRemove = triggeredCmd.includes("unfake") || (message || "").trim().toLowerCase().startsWith("/unfake");

let raw = (params || "").trim().toLowerCase();
if (!raw && message && message.trim().startsWith("/")) {
  raw = message.trim().toLowerCase().replace(/^\/(un)?fake\s*/, "").trim();
}

let parts = raw ? raw.split(/\s+/) : [];

if (parts.length === 0) {
  return Api.sendMessage({
    parse_mode: "HTML",
    text:
      "🧪 <b>Fake Stock Usage:</b>\n\n" +
      "• <code>/fake bolt carrom 3 7 15 30</code>\n" +
      "• <code>/fake bolt carrom all</code>\n" +
      "• <code>/fake all</code>\n" +
      "• <code>/unfake bolt carrom 3 7</code>\n" +
      "• <code>/unfake all</code> (saare test keys delete)"
  });
}

let targetEng = parts[0];
let targetGame = parts[1] || "all";
let targetDays = parts.slice(2);

let count = 0;

for (let eng in catalog) {
  if (targetEng !== "all" && eng !== targetEng) continue;

  for (let g in catalog[eng]) {
    if (targetGame !== "all" && g !== targetGame) continue;

    let validDays = catalog[eng][g];
    for (let d of validDays) {
      if (targetDays.length > 0 && targetDays[0] !== "all" && !targetDays.includes(String(d))) {
        continue;
      }

      let sKey = eng + "_" + g + "_" + d + "_stock";
      let arr = Bot.getProperty(sKey);
      if (!Array.isArray(arr)) arr = [];

      if (isRemove) {
        let clean = arr.filter(k => !String(k).startsWith("TEST-"));
        count += (arr.length - clean.length);
        Bot.setProperty(sKey, clean, "json");
      } else {
        for (let i = 0; i < 15; i++) {
          arr.push("TEST-" + eng.toUpperCase() + "-" + d + "D-" + Math.floor(1000 + Math.random() * 9000));
          count++;
        }
        Bot.setProperty(sKey, arr, "json");
      }
    }
  }
}

Api.sendMessage({
  parse_mode: "HTML",
  text: isRemove
    ? "🧹 <b>Removed " + count + " fake keys!</b> (Real stock 100% safe)"
    : "🧪 <b>Added " + count + " fake test keys!</b> (15 per selected plan — Admin-only)"
});
