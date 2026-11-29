import { callTelegramApi, setReaction, sendTempError, escapeTgHtml } from "../utils/telegram.js";
import { COMMAND_SPECIFICS, SYSTEM_DIALOGS, REACTIONS } from "../utils/messages.js";

export async function handleMsgdel({ env, ctx, chatId, threadId, message, args }) {
    // ===== check if replying to a message =====
    const replyTo = message.reply_to_message;
    if (!replyTo) {
        ctx.waitUntil(
            (async () => {
                await setReaction(chatId, message.message_id, REACTIONS.error, env); // feedback reaction

                await sendTempError({
                    chatId,
                    threadId,
                    messageId: message.message_id,
                    text: `${SYSTEM_DIALOGS.replyRequired}\n\n${SYSTEM_DIALOGS.autoDelNotice(10)}`,
                    env,
                    ctx,
                });
            })(),
        );
        return new Response("OK", { status: 200 });
    }

    // ===== extract position numbers =====
    let indices = [];
    if (args) {
        // extract, parse and filter numbers
        const rawNumbers = args.split(",").map((n) => parseInt(n.trim(), 10));
        const validNumbers = rawNumbers.filter((n) => !isNaN(n) && n >= 1 && n <= 10);
        indices = [...new Set(validNumbers)];

        // if no valid numbers found
        if (indices.length === 0) {
            ctx.waitUntil(
                (async () => {
                    await setReaction(chatId, message.message_id, REACTIONS.error, env); // feedback reaction

                    const syntaxErrorMsg =
                        `${SYSTEM_DIALOGS.syntaxErr}\n\n` +
                        `${SYSTEM_DIALOGS.syntaxErrNotice}\n` +
                        `- ${COMMAND_SPECIFICS.msgdel.usage1} : ${COMMAND_SPECIFICS.msgdel.desc1}\n` +
                        `- ${COMMAND_SPECIFICS.msgdel.usage2} : ${COMMAND_SPECIFICS.msgdel.desc2}\n\n` +
                        `${SYSTEM_DIALOGS.autoDelNotice(10)}`;

                    await sendTempError({
                        chatId,
                        threadId,
                        messageId: message.message_id,
                        text: syntaxErrorMsg,
                        env,
                        ctx,
                    });
                })(),
            );
            return new Response("OK", { status: 200 });
        }
    }

    // ===== handle message deletion =====
    ctx.waitUntil(
        (async () => {
            try {
                let messageIdsToDelete = [];
                const baseMsgId = replyTo.message_id;

                if (indices.length > 0) {
                    if (replyTo.media_group_id) {
                        messageIdsToDelete = indices.map((i) => baseMsgId + i - 1); // if media group
                    } else {
                        messageIdsToDelete = [baseMsgId]; // if normal message
                    }
                } else {
                    messageIdsToDelete = [baseMsgId]; // no args
                }

                messageIdsToDelete.push(message.message_id); // include trigger message
                const delPayload = {
                    chat_id: chatId,
                    message_ids: messageIdsToDelete,
                };

                const delRes = await callTelegramApi("deleteMessages", delPayload, env).then((res) => res.json());

                if (!delRes.ok) throw new Error(delRes.description);
            } catch (error) {
                await setReaction(chatId, message.message_id, REACTIONS.crash, env); // feedback reaction

                const errorMsg = `❌ <b>Không thể xoá tin nhắn!</b>\nLý do: <code>${escapeTgHtml(error.message)}</code>\n<i>(Bot cần có quyền Admin "Xoá tin nhắn" nếu đây là tin của người khác).</i>\n\n${SYSTEM_DIALOGS.autoDelNotice(10)}`;

                await sendTempError({
                    chatId,
                    threadId,
                    messageId: message.message_id,
                    text: errorMsg,
                    env,
                    ctx,
                });
            }
        })(),
    );

    return new Response("OK", { status: 200 });
}
