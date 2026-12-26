/*CMD
  command: /bcWorker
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
  command: /bcWorker
  folder: Admin
*/
let bc = Bot.getProperty("bc_queue");
if (!bc || !Array.isArray(bc.users)) return;

let batchSize = 30;
let end = Math.min(bc.index + batchSize, bc.users.length);

for (let i = bc.index; i < end; i++) {
  let targetId = bc.users[i];
  try {
    Api.sendMessage({
      chat_id: targetId,
      text: bc.text,
      parse_mode: "HTML",
      disable_web_page_preview: true
    });
    bc.sent += 1;
  } catch (e) {
    bc.failed += 1;
  }
}

bc.index = end;

// Agar abhi aur users bache hain to agla batch run karein
if (bc.index < bc.users.length) {
  Bot.setProperty("bc_queue", bc, "json");
  Bot.run({ command: "/bcWorker", run_after: 2 });
} else {
  // Complete hone par admin ko report bhejein
  Bot.setProperty("bc_queue", null, "json");
  Api.sendMessage({
    chat_id: bc.admin_id,
    parse_mode: "HTML",
    text:
      "✅ <b>Broadcast Complete!</b>\n\n" +
      "👥 Total Users: <b>" + bc.users.length + "</b>\n" +
      "📨 Processed: <b>" + bc.sent + "</b>\n" +
      "⚠️ Skipped/Error: <b>" + bc.failed + "</b>"
  });
}
