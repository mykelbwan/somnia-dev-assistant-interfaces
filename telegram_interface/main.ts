import "dotenv/config";
import TelegramBot from "node-telegram-bot-api";
import { registerHandlers } from "./handlers/chat";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TELEGRAM_BOT_TOKEN) {
  throw new Error("TELEGRAM_BOT_TOKEN environment variable is not set");
}

export const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });

// Register all handlers
registerHandlers(bot);

bot.on("polling_error", (error) => {
  if (error.message === "EFATAL") {
    console.log("Connection lost");
  } else {
    console.error("Polling error:", error.message);
  }
});

console.log("Somnia Telegram Bot is running...");