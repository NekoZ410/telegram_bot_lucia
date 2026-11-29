import { callTelegramApi, setReaction, createInlineKeyboard } from "../utils/telegram.js";
import { SYSTEM_DIALOGS, REACTIONS } from "../utils/messages.js";

export async function handleStart({ env, ctx, chatId, threadId, message }) {
    ctx.waitUntil(setReaction(chatId, message.message_id, REACTIONS.success, env)); // feedback reaction

    // clean up messages button
    const callbackDataPayload = `del_msg|${message.message_id}|${message.from.id}`;
    const replyMarkup = createInlineKeyboard([[{ text: SYSTEM_DIALOGS.btnUnderstood, callback_data: callbackDataPayload }]]);

    // ===== send start greeting =====
    ctx.waitUntil(
        (async () => {
            const payload = {
                chat_id: chatId,
                text: `✨ Chào ngài! Em là Lucia.\n\nNhập <code>\/help</code> để xem những lệnh mà em có thể thực hiện nhé!`,
                parse_mode: "HTML",
                reply_markup: replyMarkup,
            };
            if (threadId) payload.message_thread_id = threadId;

            await callTelegramApi("sendMessage", payload, env);
        })(),
    );
    return new Response("OK", { status: 200 });
}
