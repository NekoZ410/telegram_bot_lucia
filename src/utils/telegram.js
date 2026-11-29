// main: call telegram api
export const callTelegramApi = async (method, payload, env) => {
    const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`;

    const isFormData = payload instanceof FormData;
    const options = {
        method: "POST",
        body: isFormData ? payload : JSON.stringify(payload),
    };
    if (!isFormData) options.headers = { "Content-Type": "application/json" };

    return fetch(url, options);
};

// helper: auto delete messages
export const autoDeleteMessage = async (chatId, messageId, env, delayMs = 10000) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    await callTelegramApi(
        "deleteMessage",
        {
            chat_id: chatId,
            message_id: messageId,
        },
        env,
    );
};

// helper: set reaction
export const setReaction = async (chatId, messageId, emoji, env) => {
    return callTelegramApi(
        "setMessageReaction",
        {
            chat_id: chatId,
            message_id: messageId,
            reaction: [{ type: "emoji", emoji: emoji }],
        },
        env,
    );
};

// helper: create inline keyboard
export const createInlineKeyboard = (buttonRows) => {
    return {
        inline_keyboard: buttonRows,
    };
};

// helper: escape HTML specifically for Telegram parse_mode
export const escapeTgHtml = (text) => {
    if (!text) return "";
    return text
        .replace(/&(?!amp;|lt;|gt;|quot;|apos;)/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
};

// helper: send HTML message with optional threadId, reply_parameters, and extra fields
export const sendHtmlMessage = async ({ chatId, threadId, replyToMessageId, text, extra = {}, env }) => {
    const payload = {
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        ...extra,
    };
    if (threadId) payload.message_thread_id = threadId;
    if (replyToMessageId) payload.reply_parameters = { message_id: replyToMessageId };

    const res = await callTelegramApi("sendMessage", payload, env);
    return res.json();
};

// helper: send temporary error message and auto-delete both bot and user messages
export const sendTempError = async ({ chatId, threadId, messageId, text, delayMs = 10000, env, ctx }) => {
    const tgJson = await sendHtmlMessage({
        chatId,
        threadId,
        replyToMessageId: messageId,
        text,
        env,
    });
    if (tgJson?.ok) {
        ctx.waitUntil(autoDeleteMessage(chatId, tgJson.result.message_id, env, delayMs));
        if (messageId) ctx.waitUntil(autoDeleteMessage(chatId, messageId, env, delayMs));
    }
    return tgJson;
};