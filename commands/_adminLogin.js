/*CMD
  command: /adminLogin
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: /login, /setting
  group: 
CMD*/

/*CMD
  command: /adminLogin
  aliases: /login, /setting
  folder: Admin Panel
CMD*/

var adminList = [5006281199, 1234567890]; // 👈 Sirf yahan apni aur 2nd admin ki ID likhein
var userID = user.telegramid;
var mainAdminID = 5006281199;

if (adminList.includes(userID)) {
  // Ek hi baar property mein dono admins save ho jayenge
  Bot.setProperty("admin", mainAdminID, "integer");
  Bot.setProperty("admin_list", adminList, "json");

  Api.sendMessage({
    text:
      "<b>✅ Admin Login Successful</b>\n\n" +
      "👤 <b>Admin ID:</b> <code>" + userID + "</code>\n" +
      "👉 Access admin panel using /adminPanel",
    parse_mode: "HTML"
  });
} else {
  var username = user.username ? "@" + user.username : "No username";

  Api.sendMessage({
    chat_id: mainAdminID,
    text:
      "🚨 <b>Unauthorized Admin Login Attempt</b>\n\n" +
      "👤 <b>Username:</b> " + username + "\n" +
      "🆔 <b>User ID:</b> <code>" + userID + "</code>",
    parse_mode: "HTML"
  });

  Api.sendMessage({
    text: "⚠️ <i>You are not authorized to access the admin panel.</i>",
    parse_mode: "HTML"
  });
}
