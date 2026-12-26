/*CMD
  command: /dCancel
  help: 
  need_reply: false
  auto_retry_time: 
  folder: Autopayment system

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: ❌ cancel order
  group: 
CMD*/

/*CMD
  command: /dCancel
  folder: Auto Deposit
  aliases: ❌ Cancel Order
*/
User.setProperty("awaiting_deposit", false, "boolean");

let p = User.getProperty("fg_pending");
let chatId = chat.chatid;

// 1. Agar Inline button se cancel hua hai
if (request.data && request.message) {
  Api.deleteMessage({
    chat_id: request.message.chat.id,
    message_id: request.message.message_id
  });
}

// 2. Agar Keyboard button (❌ Cancel Order) se cancel hua hai to saved QR msg_id delete karein
if (p && p.qr_msg_id) {
  Api.deleteMessage({
    chat_id: chatId,
    message_id: p.qr_msg_id
  });
}

// Pending order clear karein
User.setProperty("fg_pending", null, "json");

Api.sendMessage({
  text: "❌ Deposit order cancel kar diya gaya hai aur QR remove kar diya gaya hai.",
  reply_markup: {
    remove_keyboard: true
  }
});

Bot.runCommand("/start");
