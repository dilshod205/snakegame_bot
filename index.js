const TelegramBot = require('node-telegram-bot-api');

const token = '8554225292:AAH59XeQdof3zAVN1S7g-NjQF-BKC2_5vDY';

const bot = new TelegramBot(token, { polling: true });

// O'yin holatini saqlash uchun obyekt
const games = {};

// O'yin maydoni o'lchamlari
const GRID_SIZE = 10;

// O'yinni boshlash
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const welcomeMessage = `Salom, ${msg.from.first_name}! 🐍\n\nSnake o'yiniga xush kelibsiz! O'yinni boshlash uchun /snake buyrug'ini yuboring.`;
  bot.sendMessage(chatId, welcomeMessage);
});

// Snake o'yinini boshlash
bot.onText(/\/snake/, (msg) => {
  const chatId = msg.chat.id;
  
  // Yangi o'yin yaratish
  games[chatId] = {
    snake: [{x: 5, y: 5}],
    food: generateFood(),
    direction: 'right',
    score: 0,
    isGameOver: false
  };
  
  // O'yin maydonini ko'rsatish
  sendGameBoard(chatId);
});

// Inline tugmalar uchun javob
bot.on('callback_query', (callbackQuery) => {
  const msg = callbackQuery.message;
  const chatId = msg.chat.id;
  const data = callbackQuery.data;
  
  // O'yin mavjudligini tekshirish
  if (!games[chatId] || games[chatId].isGameOver) {
    bot.answerCallbackQuery(callbackQuery.id, { text: "O'yin tugadi! Yangi o'yin boshlash uchun /snake ni bosing." });
    return;
  }
  
  // Yo'nalishni o'zgartirish
  if (['up', 'down', 'left', 'right'].includes(data)) {
    // Qarama-qarshi yo'nalishga o'tishni oldini olish
    const oppositeDirections = {
      'up': 'down',
      'down': 'up',
      'left': 'right',
      'right': 'left'
    };
    
    if (games[chatId].direction !== oppositeDirections[data]) {
      games[chatId].direction = data;
    }
    
    // Ilonni harakatlantirish
    moveSnake(chatId);
    
    // O'yin maydonini yangilash
    sendGameBoard(chatId);
  }
  
  bot.answerCallbackQuery(callbackQuery.id);
});

// Ilonni harakatlantirish funksiyasi
function moveSnake(chatId) {
  const game = games[chatId];
  const head = {...game.snake[0]};
  
  // Yangi bosh pozitsiyasini hisoblash
  switch(game.direction) {
    case 'up':
      head.y -= 1;
      break;
    case 'down':
      head.y += 1;
      break;
    case 'left':
      head.x -= 1;
      break;
    case 'right':
      head.x += 1;
      break;
  }
  
  // O'yin chegarasidan chiqib ketishni tekshirish
  if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
    game.isGameOver = true;
    return;
  }
  
  // O'ziga tegishni tekshirish
  for (let segment of game.snake) {
    if (segment.x === head.x && segment.y === head.y) {
      game.isGameOver = true;
      return;
    }
  }
  
  // Yangi boshni qo'shish
  game.snake.unshift(head);
  
  // Ovqatni yeyishni tekshirish
  if (head.x === game.food.x && head.y === game.food.y) {
    game.score += 10;
    game.food = generateFood();
    
    // Ovqat ilon tanasida paydo bo'lmasligini tekshirish
    while (isFoodOnSnake(game.food, game.snake)) {
      game.food = generateFood();
    }
  } else {
    // Ovqat yemasa, dumini olib tashlash
    game.snake.pop();
  }
}

// O'yin maydonini yuborish
function sendGameBoard(chatId) {
  const game = games[chatId];
  
  if (game.isGameOver) {
    const gameOverMessage = `💀 O'yin tugadi! 💀\n\nSizning natijangiz: ${game.score}\n\nYangi o'yin boshlash uchun /snake ni bosing.`;
    bot.sendMessage(chatId, gameOverMessage);
    return;
  }
  
  // O'yin maydonini yaratish
  let board = '';
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (x === game.food.x && y === game.food.y) {
        board += '🍎';
      } else if (isSnakeSegment(x, y, game.snake)) {
        const segmentIndex = getSnakeSegmentIndex(x, y, game.snake);
        if (segmentIndex === 0) {
          board += '🐲'; // Ilon boshi
        } else if (segmentIndex === game.snake.length - 1) {
          board += '🔺'; // Ilon dumi
        } else {
          board += '🟢'; // Ilon tanasi
        }
      } else {
        board += '◻';
      }
    }
    board += '\n';
  }
  
  board += `\nBall: ${game.score}`;
  
  // Inline keyboard yaratish
  const keyboard = {
    inline_keyboard: [
      [
        { text: '⬆️', callback_data: 'up' }
      ],
      [
        { text: '⬅️', callback_data: 'left' },
        { text: '➡️', callback_data: 'right' }
      ],
      [
        { text: '⬇️', callback_data: 'down' }
      ]
    ]
  };
  
  // Agar oldin xabar bo'lsa, uni tahrirlash, aks holda yangi xabar yuborish
  if (game.messageId) {
    bot.editMessageText(board, {
      chat_id: chatId,
      message_id: game.messageId,
      reply_markup: keyboard
    });
  } else {
    bot.sendMessage(chatId, board, {
      reply_markup: keyboard
    }).then(sentMessage => {
      game.messageId = sentMessage.message_id;
    });
  }
}

// Ilon segmentining indeksini topish
function getSnakeSegmentIndex(x, y, snake) {
  for (let i = 0; i < snake.length; i++) {
    if (snake[i].x === x && snake[i].y === y) {
      return i;
    }
  }
  return -1;
}

// Ovqat pozitsiyasini yaratish
function generateFood() {
  return {
    x: Math.floor(Math.random() * GRID_SIZE),
    y: Math.floor(Math.random() * GRID_SIZE)
  };
}

// Berilgan pozitsiyada ilon segmenti borligini tekshirish
function isSnakeSegment(x, y, snake) {
  return snake.some(segment => segment.x === x && segment.y === y);
}

// Ovqat ilon tanasida joylashganligini tekshirish
function isFoodOnSnake(food, snake) {
  return snake.some(segment => segment.x === food.x && segment.y === food.y);
}

// Xatolikni qayta ishlash
bot.on('polling_error', (error) => {
  console.log(error);
});