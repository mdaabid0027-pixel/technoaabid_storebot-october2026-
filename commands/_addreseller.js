/*CMD
  command: /addreseller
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
command: /addreseller
folder: Admin Panel
*/

let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];

if (!adminList.map(Number).includes(user.telegramid)) {
  Bot.sendMessage("❌ Only admin allowed.");
  return;
}

// Usage check
let args = message.trim().split(/\s+/);

if (args.length < 2) {
  Bot.sendMessage("Usage:\n\n/addreseller USERID USERID");
  return;
}

// All reseller IDs
let ids = args.slice(1).map(String);

// Save temp IDs
Bot.setProperty("reseller_add_targets", ids, "json");

// Auto add into team list
let team = Bot.getProperty("team_list") || [];
team = team.map(String);

for (let id of ids) {
  if (!team.includes(id)) {
    team.push(id);
  }
}

Bot.setProperty("team_list", team, "json");

// Price keys (Snake, Kos, Bolt, AimAI, Shinigami)
let keys = [
  "snake_8bp_3", "snake_8bp_10", "snake_8bp_30", "snake_8bp_90",
  "snake_carrom_3", "snake_carrom_10", "snake_carrom_30", "snake_carrom_90",

  "kos_8bp_1", "kos_8bp_7", "kos_8bp_15", "kos_8bp_30",
  "kos_carrom_1", "kos_carrom_7", "kos_carrom_15", "kos_carrom_30",

  "bolt_8bp_1", "bolt_8bp_3", "bolt_8bp_7", "bolt_8bp_15", "bolt_8bp_30",
  "bolt_carrom_1", "bolt_carrom_3", "bolt_carrom_7", "bolt_carrom_15", "bolt_carrom_30", "bolt_carrom_90",

  "aimai_8bp_1", "aimai_8bp_3", "aimai_8bp_7", "aimai_8bp_15", "aimai_8bp_30", "aimai_8bp_90",
  "aimai_carrom_1", "aimai_carrom_3", "aimai_carrom_7", "aimai_carrom_15", "aimai_carrom_30", "aimai_carrom_90",

  "shinigami_carrom_1", "shinigami_carrom_3", "shinigami_carrom_7", "shinigami_carrom_15", "shinigami_carrom_30", "shinigami_carrom_90"
];

// Show previous rates if available
for (let id of ids) {
  let oldGrid = Bot.getProperty(id + "_grid");
  let oldText = "";

  if (oldGrid && typeof oldGrid == "object") {
    for (let key of keys) {
      let value = oldGrid[key];
      if (
        value !== undefined &&
        value !== null &&
        String(value).trim() !== "" &&
        String(value) !== "XX"
      ) {
        oldText += key + "=" + value + "\n";
      }
    }
  }

  if (oldText !== "") {
    Api.sendMessage({
      parse_mode: "HTML",
      text:
        "📋 <b>PREVIOUS RATE SUGGESTION</b>\n\n" +
        "Reseller ID: <code>" + id + "</code>\n\n" +
        "<pre>" + oldText.trim() + "</pre>"
    });
  }
}

// Full copy-paste grid
let grid = keys.map(key => key + "=XX").join("\n");

Api.sendMessage({
  parse_mode: "HTML",
  text:
    "📄 <b>Send Full Reseller Price Grid</b>\n\n" +
    "Replace XX with prices, then copy-paste the complete grid:\n\n" +
    "<pre>" + grid + "</pre>"
});

// Wait for reply
Bot.runCommand("resellerGridInput");
