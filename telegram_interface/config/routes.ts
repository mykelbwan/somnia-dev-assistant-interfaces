import "dotenv/config";

const MAIN_ENTRY = process.env.MAIN_ENTRY;

if (!MAIN_ENTRY) throw new Error("MAIN_ENTRY environment variable is not set");

export const chatBotRoute = `${MAIN_ENTRY}/api/chat/stream`
