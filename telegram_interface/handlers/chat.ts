import TelegramBot from "node-telegram-bot-api";
import { streamChat } from "../service/chat.service";
import { escapeMarkdown, truncate } from "../interface/formatter";

// Simple state to track ongoing requests per user if needed
// For now, the backend is stateless, but we might want to prevent overlapping messages
const userStates = new Map<number, boolean>();

/**
 * Registers all Telegram bot handlers
 * @param bot The Telegram bot instance
 */
export function registerHandlers(bot: TelegramBot) {
  // Command: /start
  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(
      chatId,
      "*Welcome to Somnia Dev Assistant\\!* 🚀\n\nI can help you with your development tasks and answer questions about the Somnia codebase\\. Just send me a message\\!",
      { parse_mode: "MarkdownV2" },
    );
  });

  // Command: /help
  bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(
      chatId,
      "*Available Commands:*\n" +
        escapeMarkdown("/start \\-\\ Start the bot") +
        "\n" +
        escapeMarkdown("/help \\-\\ Show this help message") +
        "\n" +
        escapeMarkdown("/reset \\-\\ Reset the current conversation state"),
      { parse_mode: "MarkdownV2" },
    );
  });

  // Command: /reset
  bot.onText(/\/reset/, (msg) => {
    const chatId = msg.chat.id;
    // Currently the backend is stateless per request, but we acknowledge the reset
    bot.sendMessage(chatId, "🔄 Conversation state has been reset\\.", {
      parse_mode: "MarkdownV2",
    });
  });

  // Regular messages
  bot.on("message", async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;

    // Ignore commands (they are handled by onText)
    if (!text || text.startsWith("/")) return;

    if (userStates.get(chatId)) {
      bot.sendMessage(
        chatId,
        "⚠️ Please wait for my previous response to finish\\.",
      );
      return;
    }

    userStates.set(chatId, true);

    let placeholderMessage: TelegramBot.Message | null = null;
    let fullResponse = "";
    let lastUpdateTime = 0;
    const UPDATE_INTERVAL = 1000; // 1 second throttling for edits

    try {
      placeholderMessage = await bot.sendMessage(
        chatId,
        "_Thinking\\.\\.\\._",
        {
          parse_mode: "MarkdownV2",
        },
      );

      for await (const event of streamChat(text)) {
        switch (event.type) {
          case "token":
            fullResponse += event.content || "";
            break;
          case "cached_response":
            fullResponse = event.content || "";
            break;
          case "error":
            console.error("Backend error event:", event);
            fullResponse += `\\n\\n❌ *Error:* ${escapeMarkdown(event.message || "Something went wrong")}`;
            break;
          case "final_reason":
            if (
              event.exit_reason &&
              ![
                "COMPLETED",
                "MAX_TURNS_REACHED",
                "MAX_TOOL_CALLS_REACHED",
              ].includes(event.exit_reason)
            ) {
              fullResponse += `\\n\\n⚠️ *Terminated:* ${escapeMarkdown(event.exit_reason)}`;
            }
            break;
          case "tool_start":
            // Optional: show tool usage in stream
            // fullResponse += `\\n\\n_Using tool: ${escapeMarkdown(event.name || "unknown")}_`;
            break;
        }

        // Throttle updates to Telegram to avoid rate limits
        const now = Date.now();
        if (fullResponse && now - lastUpdateTime > UPDATE_INTERVAL) {
          await updateMessage(
            bot,
            chatId,
            placeholderMessage.message_id,
            fullResponse,
          );
          lastUpdateTime = now;
        }
      }

      // Final update
      await updateMessage(
        bot,
        chatId,
        placeholderMessage.message_id,
        fullResponse || "I couldn\\'t generate a response\\.",
      );
    } catch (error) {
      console.error("Error handling message:", error);
      if (placeholderMessage) {
        bot.editMessageText(
          "❌ An error occurred while processing your request\\.",
          {
            chat_id: chatId,
            message_id: placeholderMessage.message_id,
          },
        );
      } else {
        bot.sendMessage(
          chatId,
          "❌ An error occurred while processing your request\\.",
        );
      }
    } finally {
      userStates.delete(chatId);
    }
  });
}

/**
 * Updates a Telegram message with throttled content
 */
async function updateMessage(
  bot: TelegramBot,
  chatId: number,
  messageId: number,
  text: string,
) {
  const formattedText = truncate(text);
  try {
    await bot.editMessageText(formattedText, {
      chat_id: chatId,
      message_id: messageId,
      parse_mode: "MarkdownV2", // Use MarkdownV2
    });
  } catch (error: any) {
    // If text is the same, Telegram returns an error - we ignore it
    if (
      error.response?.body?.description?.includes("message is not modified")
    ) {
      return;
    }

    // If markdown parsing fails, fallback to plain text
    // The apostrophe in "can't" here is part of Telegram's error message, not our outgoing message.
    if (error.response?.body?.description?.includes("can't parse entities")) {
      try {
        await bot.editMessageText(formattedText, {
          chat_id: chatId,
          message_id: messageId,
        });
        return;
      } catch (innerError) {
        console.error("Error updating message in plain text:", innerError);
      }
    }
    console.error("Error updating message:", error);
  }
}
