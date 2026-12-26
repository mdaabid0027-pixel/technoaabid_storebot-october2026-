/*CMD
  command: ➕ Add Balance
  help: 
  need_reply: false
  auto_retry_time: 
  folder: Autopayment system

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

/*CMD
  command: ➕ Add Balance
  folder: Auto Deposit
*/
if (request.data) {
  Api.deleteMessage({
    chat_id: request.message.chat.id,
    message_id: request.message.message_id
  });
}

User.setProperty("awaiting_deposit", true, "boolean");

Api.sendMessage({
  text:
    "💰 *Enter Deposit Amount*\n\n" +
    "👇 Niche reply box mein amount likh kar bhejein (Example: `1`, `10`, `50`)\n\n" +
    "⏳ Minimum deposit: ₹1",
  parse_mode: "Markdown",
  reply_markup: {
    keyboard: [
      [{ text: "❌ Cancel Order", style: "danger" }]
    ],
    resize_keyboard: true,
    one_time_keyboard: true
  }
});

Bot.runCommand("/depositAmount");
