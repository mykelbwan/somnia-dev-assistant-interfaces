# Somnia Dev Assistant - Telegram Interface

This is the Telegram bot interface for the Somnia RAG FastAPI backend. It allows developers to interact with the Somnia RAG agent directly through Telegram.

## Features

- **Streaming Responses**: Messages are streamed from the FastAPI backend and updated in real-time on Telegram.
- **Throttled Updates**: Telegram message edits are throttled to respect rate limits.
- **Clean Architecture**: Separation of concerns between API communication, message handling, and formatting.
- **Commands**: Support for `/start`, `/help`, and `/reset`.

## Architecture

- `main.ts`: Bot initialization and handler registration.
- `service/chat.service.ts`: Handles communication with the FastAPI backend, parsing the SSE stream.
- `handlers/chat.ts`: Manages Telegram updates, bot commands, and the message editing loop.
- `interface/formatter.ts`: Utility functions for text formatting and truncation.
- `config/routes.ts`: Centralized API route configuration.

## Prerequisites

- Node.js (v18 or higher)
- pnpm 
- A running instance of the Somnia RAG FastAPI backend

## Setup

1.  **Clone the repository** (if you haven't already).
    ```bash
    git clone https://github.com/mykelbwan/somnia-dev-assistant-interfaces.git
    ```
2.  **Navigate to the telegram interface directory**:
    ```bash
    cd telegram_interface
    ```
3.  **Install dependencies**:
    ```bash
    pnpm install
    ```
4.  **Configure environment variables**:
    Copy `.env.example` to `.env` and fill in your values:
    ```bash
    cp .env.example .env
    ```
    - `TELEGRAM_BOT_TOKEN`: Your bot token from @BotFather.
    - `MAIN_ENTRY`: The base URL of your FastAPI backend (e.g., `http://localhost:8000`).

## Running the Bot

### Development Mode
Runs the bot with `ts-node` for quick development:
```bash
pnpm dev
```

### Production Mode
Builds the project and runs the compiled JavaScript:
```bash
pnpm build
pnpm start
```

## How Streaming Works

The bot uses the `axios` library with `responseType: 'stream'` to connect to the FastAPI `/api/chat/stream` endpoint. It parses Server-Sent Events (SSE) and accumulates tokens. To avoid Telegram's rate limits for message editing, the bot throttles updates to once per second.
