import { callTelegramApi, setReaction, createInlineKeyboard } from "../utils/telegram.js";
import { COMMAND_SPECIFICS, SYSTEM_DIALOGS, REACTIONS } from "../utils/messages.js";

export async function handleHelp({ env, ctx, chatId, threadId, message }) {
    ctx.waitUntil(setReaction(chatId, message.message_id, REACTIONS.success, env)); // feedback reaction

    let helpText = `🛠 <b>Các lệnh của Lucia:</b>\n`;
    for (const [cmd, guide] of Object.entries(COMMAND_SPECIFICS)) {
        if (guide.desc1) helpText += `- <code>/${cmd}</code>: ${guide.desc1}\n`;
    }
    helpText += `\n${SYSTEM_DIALOGS.tips}\n- ${COMMAND_SPECIFICS.help.tips1}`;

    // clean up messages button
    const callbackDataPayload = `del_msg|${message.message_id}|${message.from.id}`;
    const replyMarkup = createInlineKeyboard([[{ text: SYSTEM_DIALOGS.btnUnderstood, callback_data: callbackDataPayload }]]);

    // ===== send help message =====
    ctx.waitUntil(
        (async () => {
            const payload = {
                chat_id: chatId,
                text: helpText,
                parse_mode: "HTML",
                reply_markup: replyMarkup,
            };
            if (threadId) payload.message_thread_id = threadId;

            await callTelegramApi("sendMessage", payload, env);
        })(),
    );
    return new Response("OK", { status: 200 });
}
