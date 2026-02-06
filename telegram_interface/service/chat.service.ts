import { chatBotRoute } from "../config/routes";
import axios from "axios";
import { Readable } from "stream";

export interface ChatEvent {
  type: "token" | "tool_start" | "tool_end" | "final_reason" | "message_start" | "message_end" | "cached_response" | "error";
  content?: string;
  name?: string;
  input?: any;
  output?: any;
  exit_reason?: string;
  detail?: string;
  message?: string;
}

/**
 * Streams chat responses from the Somnia RAG FastAPI backend.
 * @param query The user's message
 * @yields ChatEvent objects parsed from the SSE stream
 */
export async function* streamChat(query: string): AsyncGenerator<ChatEvent> {
  try {
    const response = await axios.post(
      chatBotRoute,
      { query },
      { 
        responseType: "stream",
        headers: {
          "Accept": "text/event-stream",
          "Content-Type": "application/json"
        }
      }
    );

    const stream = response.data as Readable;

    let buffer = "";
    for await (const chunk of stream) {
      buffer += chunk.toString();
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (!data) continue;
          
          try {
            const event: ChatEvent = JSON.parse(data);
            yield event;
          } catch (e) {
            console.error("Error parsing SSE data:", e, data);
          }
        }
      }
    }
  } catch (error: any) {
    if (axios.isAxiosError(error)) {
      yield {
        type: "error",
        detail: "BACKEND_CONNECTION_ERROR",
        message: error.message
      };
    } else {
      yield {
        type: "error",
        detail: "UNKNOWN_ERROR",
        message: error.message || "An unexpected error occurred"
      };
    }
  }
}