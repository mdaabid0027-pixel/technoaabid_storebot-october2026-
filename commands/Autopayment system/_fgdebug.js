/*CMD
  command: /fgdebug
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
  command: /fgdebug
  folder: Auto Deposit
*/
if (String(user.telegramid) != String(Bot.getProperty("admin"))) return;

let p = User.getProperty("fg_pending");
let id = params || (p && p.order_id);
if (!id) return Bot.sendMessage("Order ID do: /fgdebug fg_XXXX");

HTTP.get({
  url: "https://famgateway.in/api/verify-order.php?order_id=" + encodeURIComponent(id),
  headers: { "X-Api-Key": Bot.getProperty("FG_API_KEY") },
  success: "/fgdebugResult",
  error: "/fgdebugResult"
});
