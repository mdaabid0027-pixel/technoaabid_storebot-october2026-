/*CMD
  command: /depositAmount
  help: 
  need_reply: true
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
  command: /depositAmount
  folder: Auto Deposit
  wait_for_answer: true
*/
User.setProperty("awaiting_deposit", false, "boolean");

let rawText = (params || message || "").trim();

if (rawText === "❌ Cancel Order" || rawText.toLowerCase() === "cancel") {
  Bot.runCommand("/dCancel");
  return;
}

let KEY = Bot.getProperty("FG_API_KEY");
if (!KEY) {
  Bot.sendMessage("⚠️ *Setup Error:* Admin ne abhi `FG_API_KEY` set nahi ki hai.", { parse_mode: "Markdown" });
  return;
}

let amount = parseFloat(rawText);

if (isNaN(amount) || amount < 1) {
  Api.sendMessage({
    text: "❌ *Invalid Amount:* Sahi number likhein (minimum ₹1).\n\nDobara try karne ke liye niche button dabayein:",
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [{ text: "🔄 Try Again", callback_data: "Add Balance", style: "primary" }]
      ]
    }
  });
  return;
}

User.setProperty("fg_amount", amount, "float");

Api.sendMessage({
  text: "⏳ *Generating UPI QR for ₹" + amount + "...*",
  parse_mode: "Markdown",
  reply_markup: {
    keyboard: [
      [{ text: "❌ Cancel Order", style: "danger" }]
    ],
    resize_keyboard: true
  }
});

HTTP.post({
  url: "https://famgateway.in/api/create-order",
  headers: {
    "Content-Type": "application/json",
    "X-Api-Key": KEY
  },
  body: JSON.stringify({
    amount: amount,
    customer_name: user.first_name || "Customer"
  }),
  success: "/dCreated",
  error: "/dError"
});
