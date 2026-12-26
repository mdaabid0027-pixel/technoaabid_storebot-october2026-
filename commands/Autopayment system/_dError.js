/*CMD
  command: /dError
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
  command: /dError
  folder: Auto Deposit
*/
let reason = "Server connection failed";
try {
  if (content) {
    let errJson = JSON.parse(content);
    reason = errJson.message || errJson.error || content;
  }
} catch (e) {
  if (content) reason = String(content).substring(0, 150);
}

Api.sendMessage({
  text:
    "⚠️ *QR Generate Nahi Ho Paaya!*\n\n" +
    "📌 *Reason:* `" + reason + "`\n" +
    "💡 *Tip:* Agar same amount (₹1/₹10) busy ho to ₹2 ya ₹11 try karein.",
  parse_mode: "Markdown",
  reply_markup: {
    inline_keyboard: [
      [{ text: "🔄 Retry Deposit", callback_data: "➕ Add Balance", style: "primary" }]
    ]
  }
});
