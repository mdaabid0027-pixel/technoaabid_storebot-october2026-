/*CMD
  command: /adminPanel
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER
/userhistory USERID
/userdeposit Userid "👉 check deposit Recieved of user"
/paymentstats "👉 check Bot All Recieved Payment ✅
  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
command: /adminPanel
folder: Admin Panel
*/

let adminList = Bot.getProperty("admin_list") || [Bot.getProperty("admin")];
let userId = user.telegramid;
let botLink = "@" + bot.name;

if (adminList.map(Number).includes(userId)) {

  let adminName = user.first_name;

  let text =
    "👋 <b>Hello " + adminName + "</b>\n\n" +
    "Welcome to <b>Admin Panel</b> of " + botLink + "\n\n" +
    "Manage your bot from options below:";

  let buttons = [
    [
      { text: "📦 Upload Snake Stock", callback_data: "/stockSnakeEngine", style: "success" },
      { text: "📦 Upload Kos Stock", callback_data: "/stockKosEngine", style: "primary" }
    ],
    [
      { text: "📦 Upload Bolt Stock", callback_data: "/stockBoltEngine", style: "success" },
      { text: "📦 Upload AimAi Stock", callback_data: "/stockAimAI", style: "primary" }
    ],
    [
      { text: "📦 Upload Shinigami Stock", callback_data: "/stockShinigami", style: "success" },
      { text: "📊 View Stock", callback_data: "/viewStock", style: "primary" }
    ],
    [
      { text: "💲 Set User Price", callback_data: "/managePrices", style: "primary" },
      { text: "💼 View Resellers", callback_data: "/viewReseller", style: "success" }
    ],
    [
      { text: "🔐 Add Reseller", callback_data: "/addreseller", style: "success" },
      { text: "🚫 Remove Reseller", callback_data: "/removereseller", style: "danger" }
    ],
    [
      { text: "➕ Add Balance", callback_data: "/addbalance", style: "success" },
      { text: "➖ Remove Balance", callback_data: "/removebalance", style: "danger" }
    ],
    [
      { text: "📄 Change QR", callback_data: "/changeQR", style: "primary" },
      { text: "📡 Set Log Channel", callback_data: "/setlogchannel", style: "success" }
    ],
    [
      { text: "🚨 Set Alert Channel", callback_data: "/setalertchannel", style: "danger" },
      { text: "📢 Set User Log Chan", callback_data: "/setUserLogChannel", style: "primary" }
    ],
    [
      { text: "🔒 Set Private Log Chan", callback_data: "/setprivateLogChannel", style: "success" }
    ]
  ];

  Api.sendMessage({
    text: text,
    reply_markup: { inline_keyboard: buttons },
    parse_mode: "HTML"
  });

} else {

  let mainAdmin = Bot.getProperty("admin");
  let username = user.username ? "@" + user.username : "NoUsername";

  if (mainAdmin) {
    Api.sendMessage({
      chat_id: mainAdmin,
      text:
        "🚨 <b>Unauthorized Admin Panel Access Attempt</b>\n\n" +
        "👤 Username: " + username +
        "\n🆔 ID: <code>" + userId + "</code>",
      parse_mode: "HTML"
    });
  }

  Api.sendMessage({
    text: "⚠️ You are not authorized to access admin panel.",
    parse_mode: "HTML"
  });

}
