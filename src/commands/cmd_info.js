import { callTelegramApi, setReaction, createInlineKeyboard, escapeTgHtml } from "../utils/telegram.js";
import { SYSTEM_DIALOGS, REACTIONS } from "../utils/messages.js";

export async function handleInfo({ message, threadId, chatId, request, env, ctx }) {
    ctx.waitUntil(setReaction(chatId, message.message_id, REACTIONS.success, env)); // feedback reaction

    // ===== if reply to an user =====
    const replyTo = message.reply_to_message;
    const isRealReply = Boolean(replyTo) && !replyTo.forum_topic_created && replyTo.message_id !== threadId;
    if (isRealReply) {
        const targetChat = replyTo.sender_chat;
        const targetUser = replyTo.from;

        const name = escapeTgHtml(targetChat ? targetChat.title || "N/A" : `${targetUser?.first_name || ""} ${targetUser?.last_name || ""}`.trim() || "N/A");
        const rawUsername = targetChat ? targetChat.username : targetUser?.username;
        const username = rawUsername ? escapeTgHtml(`@${rawUsername}`) : "N/A";
        const userId = targetChat ? targetChat.id : targetUser?.id || "N/A";
        const isPremium = !targetChat && targetUser?.is_premium ? "True" : "False";
        const isBot = !targetChat && targetUser?.is_bot ? "True" : "False";

        const memberInfoText =
            `🪬 <b>Em biết gì vể người này?</b>\n` +
            `- Tên: ${name}\n` +
            `- Username: ${username} | User ID: ${userId}\n` +
            `- Mã ngôn ngữ ứng dụng: ${langCode}\n` +
            `- Đã đăng ký Premium?: ${isPremium} | Là bot?: ${isBot}`;

        // clean up messages button
        const callbackDataPayload = `del_msg|${message.message_id}|${message.from.id}`;
        const replyMarkup = createInlineKeyboard([[{ text: SYSTEM_DIALOGS.btnUnderstood, callback_data: callbackDataPayload }]]);

        ctx.waitUntil(
            (async () => {
                const payload = {
                    chat_id: chatId,
                    text: memberInfoText,
                    parse_mode: "HTML",
                    reply_parameters: { message_id: message.message_id },
                    reply_markup: replyMarkup,
                };
                if (threadId) payload.message_thread_id = threadId;

                await callTelegramApi("sendMessage", payload, env);
            })(),
        );
        return new Response("OK", { status: 200 });
    }

    // ===== if not reply to an user =====
    // pre-extract due to waitUntil async
    const from = message.from;
    const name = escapeTgHtml(`${from.first_name || ""} ${from.last_name || ""}`.trim() || "N/A");
    const username = from.username ? escapeTgHtml(`@${from.username}`) : "N/A";
    const userId = from.id;
    const langCode = escapeTgHtml(from.language_code || "N/A");
    const isPremium = from.is_premium ? "True" : "False";
    const isBot = from.is_bot ? "True" : "False";
    const segmentSender =
        `🪬 <b>Em biết gì vể ngài?</b>\n` +
        `- Tên: ${name}\n` +
        `- Username: ${username} | User ID: ${userId}\n` +
        `- Mã ngôn ngữ ứng dụng: ${langCode}\n` +
        `- Đã đăng ký Premium?: ${isPremium} | Là bot?: ${isBot}\n`;

    const chatType = message.chat.type;
    const topicId = message.message_thread_id;
    let segmentPositioning = `\n🗺 <b>Đây là đâu?</b>\n` + `- Phân loại chat: ${chatType} | Chat ID: ${chatId}\n`;
    if (topicId) segmentPositioning += `- Có chia topic?: True | Topic ID: ${topicId}\n`;

    const ip = request.headers?.get("cf-connecting-ip") || "Unknown";
    const country = request.headers?.get("cf-ipcountry") || "Unknown";
    const colo = request.cf?.colo || "Unknown";
    const asnOrg = escapeTgHtml(request.cf?.asOrganization || "Unknown");
    const versionId = env.CF_VERSION_METADATA?.id.substring(0, 8) || "N/A";
    const segmentServer =
        `\n🛰 <b>Nơi nào chứa em?</b>\n` +
        `- IP: ${ip} | Quốc gia: ${country}\n` +
        `- Colo (Máy chủ vật lý): ${colo} | ISP: ${asnOrg}\n` +
        `- ID phiên bản triển khai cuối: <code>${versionId}</code>\n`;

    ctx.waitUntil(
        (async () => {
            let segmentPermissions = `\n🛡 <b>Quyền hạn mà em được trao:</b>`;
            if (chatType === "private") {
                segmentPermissions += `\n- Cấp độ: <b>Toàn quyền</b> (Trò chuyện riêng tư)`;
            } else {
                try {
                    const botId = env.TELEGRAM_BOT_TOKEN.split(":")[0];
                    const [chatRes, memberRes] = await Promise.all([
                        callTelegramApi("getChat", { chat_id: chatId }, env).then((res) => res.json()),
                        callTelegramApi("getChatMember", { chat_id: chatId, user_id: botId }, env).then((res) => res.json()),
                    ]);

                    const memberStatus = memberRes.ok ? memberRes.result.status : "Unknown";
                    segmentPermissions += `\n- Cấp độ: <b>${memberStatus.toUpperCase()}</b>`;

                    // categorize permissions
                    const isAdmin = memberStatus === "administrator" || memberStatus === "creator";
                    const dp = chatRes.ok && chatRes.result.permissions ? chatRes.result.permissions : {};
                    const ap = isAdmin && memberRes.ok ? memberRes.result : {};
                    const userPermsList = [
                        { raw: "can_send_messages", granted: !!dp.can_send_messages, group: "Create" },
                        { raw: "can_send_audios", granted: !!dp.can_send_audios, group: "Create" },
                        { raw: "can_send_documents", granted: !!dp.can_send_documents, group: "Create" },
                        { raw: "can_send_photos", granted: !!dp.can_send_photos, group: "Create" },
                        { raw: "can_send_videos", granted: !!dp.can_send_videos, group: "Create" },
                        { raw: "can_send_polls", granted: !!dp.can_send_polls, group: "Create" },
                        { raw: "can_add_web_page_previews", granted: !!dp.can_add_web_page_previews, group: "Create" },
                        { raw: "can_change_info", granted: !!dp.can_change_info, group: "Update" },
                        { raw: "can_pin_messages", granted: !!dp.can_pin_messages, group: "Update" },
                        { raw: "can_invite_users", granted: !!dp.can_invite_users, group: "Other" },
                    ];

                    const adminPermsList = [
                        { raw: "can_post_messages", granted: !!ap.can_post_messages, group: "Create" }, // channel only
                        { raw: "can_change_info", granted: !!ap.can_change_info, group: "Update" },
                        { raw: "can_edit_messages", granted: !!ap.can_edit_messages, group: "Update" }, // channel only
                        { raw: "can_pin_messages", granted: !!ap.can_pin_messages, group: "Update" },
                        { raw: "can_promote_members", granted: !!ap.can_promote_members, group: "Update" },
                        { raw: "can_restrict_members", granted: !!ap.can_restrict_members, group: "Update" },
                        { raw: "can_delete_messages", granted: !!ap.can_delete_messages, group: "Delete" },
                        { raw: "can_invite_users", granted: !!ap.can_invite_users, group: "Other" },
                        { raw: "can_manage_chat", granted: !!ap.can_manage_chat, group: "Other" },
                        { raw: "is_anonymous", granted: !!ap.is_anonymous, group: "Other" },
                    ];

                    // group permissions by category
                    const renderGroupedList = (list) => {
                        const groups = { Create: [], Read: [], Update: [], Delete: [], Other: [] };
                        list.forEach((p) => {
                            if (groups[p.group]) groups[p.group].push(p);
                        });

                        let output = "";
                        for (const [groupName, perms] of Object.entries(groups)) {
                            if (perms.length > 0) {
                                perms.sort((a, b) => a.raw.localeCompare(b.raw)); // sort alphabetically
                                perms.forEach((p) => (output += `${p.granted ? "✅" : "❌"} <code>${p.raw}</code>\n`));
                            }
                        }
                        return output.trim();
                    };

                    // render permissions
                    if (chatType !== "channel") segmentPermissions += `\n- Quyền <b>USER</b>:\n${renderGroupedList(userPermsList)}`;
                    else segmentPermissions += `\n- Quyền <b>USER</b>:\n(Không áp dụng cho Channel)`;

                    if (isAdmin) segmentPermissions += `\n- Quyền <b>ADMIN</b>:\n${renderGroupedList(adminPermsList)}`;
                } catch (error) {
                    segmentPermissions += `- Lỗi: Không thể trích xuất do lỗi API.`;
                }

                segmentPermissions += `\n`;
            }

            const infoText = segmentSender + segmentPositioning + segmentServer + segmentPermissions;

            // clean up messages button
            const callbackDataPayload = `del_msg|${message.message_id}|${message.from.id}`;
            const replyMarkup = createInlineKeyboard([[{ text: SYSTEM_DIALOGS.btnUnderstood, callback_data: callbackDataPayload }]]);

            // ===== send detailed info =====
            const payload = {
                chat_id: chatId,
                text: infoText,
                parse_mode: "HTML",
                reply_markup: replyMarkup,
            };
            if (threadId) payload.message_thread_id = threadId;

            await callTelegramApi("sendMessage", payload, env);
        })(),
    );
    return new Response("OK", { status: 200 });
}
