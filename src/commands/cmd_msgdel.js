import { callTelegramApi, setReaction, autoDeleteMessage, escapeTgHtml } from "../utils/telegram.js";

export async function handleMsgdel({ env, ctx, chatId, threadId, message, args }) {
    // check if replying to a message
    const replyTo = message.reply_to_message;
    if (!replyTo) {
        ctx.waitUntil(
            (async () => {
                await setReaction(chatId, message.message_id, "😢", env);
                const payload = {
                    chat_id: chatId,
                    text: `⚠️ Vui lòng <b>Reply (Trả lời)</b> vào tin nhắn bạn muốn thao tác!\n\n<b>[Thông báo sẽ tự động xoá sau 5s.]</b>`,
                    parse_mode: "HTML",
                    reply_parameters: { message_id: message.message_id },
                };
                if (threadId) payload.message_thread_id = threadId;

                const tgRes = await callTelegramApi("sendMessage", payload, env).then((res) => res.json());
                if (tgRes.ok) {
                    ctx.waitUntil(autoDeleteMessage(chatId, tgRes.result.message_id, env, 5000));
                    ctx.waitUntil(autoDeleteMessage(chatId, message.message_id, env, 5000));
                }
            })(),
        );
        return new Response("OK", { status: 200 });
    }

    // extract position numbers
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
                    await setReaction(chatId, message.message_id, "🤔", env);
                    const syntaxErrorMsg =
                        `⚠️ <b>Sai cú pháp!</b>\n` +
                        `\n` +
                        `Vui lòng sử dụng đúng cú pháp:\n` +
                        `- <code>/msgdel</code> : Xoá tin nhắn được chọn.\n` +
                        `- <code>/msgdel 1,3, 5</code>: Xoá các ảnh số 1, 3, 5 trong album media (Chỉ chấp nhận từ 1 đến 10).\n` +
                        `\n` +
                        `<b>[Thông báo sẽ tự động xoá sau 10s.]</b>`;

                    const payload = {
                        chat_id: chatId,
                        text: syntaxErrorMsg,
                        parse_mode: "HTML",
                        reply_parameters: { message_id: message.message_id },
                    };
                    if (threadId) payload.message_thread_id = threadId;

                    const tgRes = await callTelegramApi("sendMessage", payload, env).then((res) => res.json());
                    if (tgRes.ok) {
                        ctx.waitUntil(autoDeleteMessage(chatId, tgRes.result.message_id, env, 10000));
                        ctx.waitUntil(autoDeleteMessage(chatId, message.message_id, env, 10000));
                    }
                })(),
            );
            return new Response("OK", { status: 200 });
        }
    }

    // 3. THUẬT TOÁN GOM ID ĐỂ XÓA (BATCH DELETION)
    ctx.waitUntil(
        (async () => {
            try {
                let messageIdsToDelete = [];
                const baseMsgId = replyTo.message_id;

                if (indices.length > 0) {
                    if (replyTo.media_group_id) {
                        // CASE 2: Là Album VÀ có truyền số -> Xóa các ảnh được chỉ định bằng nội suy ID
                        messageIdsToDelete = indices.map((i) => baseMsgId + i - 1);
                    } else {
                        // CASE 3 (Fallback): Có truyền số nhưng là tin nhắn thường -> Chỉ xóa tin đó
                        messageIdsToDelete = [baseMsgId];
                    }
                } else {
                    // CASE 1: Lệnh không tham số -> Chỉ xóa tin được chọn
                    messageIdsToDelete = [baseMsgId];
                }

                // Luôn cộng thêm ID của lệnh /msgdel vào danh sách để xóa cùng lúc (Tự tiêu hủy)
                messageIdsToDelete.push(message.message_id);

                // Gọi API deleteMessages (Gửi 1 lần, xóa nhiều tin)
                const delPayload = {
                    chat_id: chatId,
                    message_ids: messageIdsToDelete,
                };

                const delRes = await callTelegramApi("deleteMessages", delPayload, env).then((res) => res.json());

                if (!delRes.ok) {
                    throw new Error(delRes.description);
                }
            } catch (error) {
                // Thất bại: Thả reaction khóc và báo lỗi chi tiết
                await setReaction(chatId, message.message_id, "😭", env);
                const errorMsg = `❌ <b>Không thể xoá tin nhắn!</b>\nLý do: <code>${escapeTgHtml(error.message)}</code>\n<i>(Bot cần có quyền Admin "Xoá tin nhắn" nếu đây là tin của người khác).</i>\n\n<b>[Thông báo sẽ tự động xoá sau 10s.]</b>`;

                const payload = {
                    chat_id: chatId,
                    text: errorMsg,
                    parse_mode: "HTML",
                    reply_parameters: { message_id: message.message_id },
                };
                if (threadId) payload.message_thread_id = threadId;

                const tgRes = await callTelegramApi("sendMessage", payload, env).then((res) => res.json());
                if (tgRes.ok) {
                    ctx.waitUntil(autoDeleteMessage(chatId, tgRes.result.message_id, env, 10000));
                    ctx.waitUntil(autoDeleteMessage(chatId, message.message_id, env, 10000));
                }
            }
        })(),
    );

    return new Response("OK", { status: 200 });
}
