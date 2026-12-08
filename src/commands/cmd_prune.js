import { callTelegramApi, setReaction, sendTempError, escapeTgHtml } from "../utils/telegram.js";
import { COMMAND_SPECIFICS, SYSTEM_DIALOGS, REACTIONS } from "../utils/messages.js";

export async function handlePrune({ env, ctx, chatId, threadId, message }) {
    // ===== check if replying to a message =====
    const replyTo = message.reply_to_message;
    if (!replyTo) {
        ctx.waitUntil(
            (async () => {
                await setReaction(chatId, message.message_id, REACTIONS.error, env); // feedback reaction

                const syntaxMsg =
                    `${SYSTEM_DIALOGS.replyRequired}\n\n` +
                    `${SYSTEM_DIALOGS.syntaxErrNotice}\n` +
                    `- ${COMMAND_SPECIFICS.prune.usage1} : ${COMMAND_SPECIFICS.prune.desc1}\n\n` +
                    `${SYSTEM_DIALOGS.tips} ${COMMAND_SPECIFICS.prune.tips1}\n\n` +
                    `${SYSTEM_DIALOGS.autoDelNotice(10)}`;

                await sendTempError({
                    chatId,
                    threadId,
                    messageId: message.message_id,
                    text: syntaxMsg,
                    env,
                    ctx,
                });
            })(),
        );
        return new Response("OK", { status: 200 });
    }

    // ===== handle message deletion =====
    ctx.waitUntil(
        (async () => {
            try {
                // verify target message ownership
                const botId = env.TELEGRAM_BOT_TOKEN ? Number(env.TELEGRAM_BOT_TOKEN.split(":")[0]) : null;
                const botUsername = (env.BOT_USERNAME || "uruha_lucia_bot").toLowerCase();

                const isTargetBot = Boolean(replyTo.from?.is_bot) && ((botId !== null && replyTo.from.id === botId) || replyTo.from.username?.toLowerCase() === botUsername);

                const isTargetCaller = !replyTo.sender_chat && !message.sender_chat && Boolean(replyTo.from?.id && message.from?.id) && replyTo.from.id === message.from.id;

                let isAllowed = isTargetBot || isTargetCaller;

                // verify if caller has group delete permission when targeting someone else's message
                const isGroupChat = message.chat?.type === "group" || message.chat?.type === "supergroup";
                if (!isAllowed && isGroupChat) {
                    if (message.sender_chat?.id === chatId) {
                        isAllowed = true; // anonymous admin = group itself
                    } else if (message.from?.id) {
                        const memberRes = await callTelegramApi("getChatMember", { chat_id: chatId, user_id: message.from.id }, env).then((res) => res.json());
                        const member = memberRes?.ok ? memberRes.result : null;
                        if (member && (member.status === "creator" || (member.status === "administrator" && member.can_delete_messages))) {
                            isAllowed = true;
                        }
                    }
                }

                if (!isAllowed) {
                    await setReaction(chatId, message.message_id, REACTIONS.error, env); // feedback reaction

                    const deniedMsg = `⛔ <b>Không có quyền xoá!</b>\nLý do: <code>Chỉ có thể xóa tin nhắn được chọn của bản thân hoặc chính bot này.</code>\n<i>(Cần có quyền <code>can_delete_messages</code> nếu là tin nhắn của người khác).</i>\n\n${SYSTEM_DIALOGS.autoDelNotice(10)}`;

                    await sendTempError({
                        chatId,
                        threadId,
                        messageId: message.message_id,
                        text: deniedMsg,
                        env,
                        ctx,
                    });
                    return;
                }

                const delPayload = {
                    chat_id: chatId,
                    message_ids: [replyTo.message_id, message.message_id],
                };

                const delRes = await callTelegramApi("deleteMessages", delPayload, env).then((res) => res.json());
                if (!delRes.ok) throw new Error(delRes.description);
            } catch (error) {
                await setReaction(chatId, message.message_id, REACTIONS.crash, env); // feedback reaction

                const errorMsg = `❌ <b>Không thể xoá tin nhắn!</b>\nLý do: <code>${escapeTgHtml(error.message)}</code>\n<i>(Cần có quyền <code>can_delete_messages</code> nếu là tin nhắn của người khác).</i>\n\n${SYSTEM_DIALOGS.autoDelNotice(10)}`;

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
