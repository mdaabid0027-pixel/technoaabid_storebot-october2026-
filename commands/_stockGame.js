/*CMD
  command: /stockGame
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
command: /stockGame
*/

let game = (params || "").trim().toLowerCase();
User.setProperty("stock_game", game, "string");

let engine = User.getProperty("stock_engine");

if (engine == "snake") {
  return Api.sendMessage({
    text: "Select Duration:",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "3 Days", callback_data: "/stockDuration 3" },
          { text: "10 Days", callback_data: "/stockDuration 10" }
        ],
        [
          { text: "30 Days", callback_data: "/stockDuration 30" },
          { text: "90 Days", callback_data: "/stockDuration 90" }
        ]
      ]
    }
  });
}

if (engine == "kos") {
  return Api.sendMessage({
    text: "Select Duration:",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "1 Day", callback_data: "/stockDuration 1" },
          { text: "7 Days", callback_data: "/stockDuration 7" }
        ],
        [
          { text: "15 Days", callback_data: "/stockDuration 15" },
          { text: "30 Days", callback_data: "/stockDuration 30" }
        ]
      ]
    }
  });
}

if (engine == "bolt") {
  let rows = [
    [
      { text: "1 Day", callback_data: "/stockDuration 1" },
      { text: "3 Days", callback_data: "/stockDuration 3" }
    ],
    [
      { text: "7 Days", callback_data: "/stockDuration 7" },
      { text: "15 Days", callback_data: "/stockDuration 15" }
    ]
  ];

  if (game == "8bp") {
    rows.push([{ text: "30 Days", callback_data: "/stockDuration 30" }]);
  } else {
    rows.push([
      { text: "30 Days", callback_data: "/stockDuration 30" },
      { text: "90 Days", callback_data: "/stockDuration 90" }
    ]);
  }

  return Api.sendMessage({
    text: "Select Duration:",
    reply_markup: { inline_keyboard: rows }
  });
}

// AIMAI & SHINIGAMI (1/3/7/15/30/90 Days)
if (engine == "aimai" || engine == "shinigami") {
  return Api.sendMessage({
    text: "Select Duration:",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "1 Day", callback_data: "/stockDuration 1" },
          { text: "3 Days", callback_data: "/stockDuration 3" }
        ],
        [
          { text: "7 Days", callback_data: "/stockDuration 7" },
          { text: "15 Days", callback_data: "/stockDuration 15" }
        ],
        [
          { text: "30 Days", callback_data: "/stockDuration 30" },
          { text: "90 Days", callback_data: "/stockDuration 90" }
        ]
      ]
    }
  });
}
