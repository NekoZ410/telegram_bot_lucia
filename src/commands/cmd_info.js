import { callTelegramApi, setReaction, createInlineKeyboard, escapeTgHtml } from "../utils/telegram.js";
import { COMMAND_SPECIFICS, SYSTEM_DIALOGS, REACTIONS } from "../utils/messages.js";

// helper: common formatting user info
const formatUserSegment = ({ user, senderChat = null, includeLang = false }) => {
    const name = escapeTgHtml(senderChat ? senderChat.title || "N/A" : `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || "N/A");
    const rawUsername = senderChat ? senderChat.username : user?.username;
    const username = rawUsername ? escapeTgHtml(`@${rawUsername}`) : "N/A";
    const userId = senderChat ? senderChat.id : user?.id || "N/A";
    const isPremium = !senderChat && user?.is_premium ? "True" : "False";
    const isBot = !senderChat && user?.is_bot ? "True" : "False";

    const lines = [`- Tên: ${name}`, `- Username: ${username} | User ID: ${userId}`];
    if (includeLang) lines.push(`- Mã ngôn ngữ ứng dụng: ${escapeTgHtml(user?.language_code || "N/A")}`);

    lines.push(`- Đã đăng ký Premium?: ${isPremium} | Là bot?: ${isBot}`);

    return lines.join("\n");
};

export async function handleInfo({ message, threadId, chatId, request, env, ctx }) {
    ctx.waitUntil(setReaction(chatId, message.message_id, REACTIONS.success, env)); // feedback reaction

    // detect real reply to avoid implicit topic root replies
    const replyTo = message.reply_to_message;
    const isRealReply = Boolean(replyTo) && !replyTo.forum_topic_created && replyTo.message_id !== threadId;

    // pre-extract metadata before enter async waitUntil
    const chatType = message.chat.type;
    const topicId = message.message_thread_id;
    const ip = request.headers?.get("cf-connecting-ip") || "Unknown";
    const country = request.headers?.get("cf-ipcountry") || "Unknown";
    const colo = request.cf?.colo || "Unknown";
    const asnOrg = escapeTgHtml(request.cf?.asOrganization || "Unknown");
    const versionId = env.CF_VERSION_METADATA?.id.substring(0, 8) || "N/A";

    // clean up messages button
    const callbackDataPayload = `del_msg|${message.message_id}|${message.from.id}`;
    const replyMarkup = createInlineKeyboard([[{ text: SYSTEM_DIALOGS.btnUnderstood, callback_data: callbackDataPayload }]]);

    ctx.waitUntil(
        (async () => {
            let infoText = "";

            // if reply to a message
            if (isRealReply) {
                infoText =
                    `🪬 <b>Em biết gì vể người dùng này?</b>\n` +
                    formatUserSegment({
                        user: replyTo.from,
                        senderChat: replyTo.sender_chat,
                        includeLang: false,
                    });
            }
            // if not reply to a message
            else {
                const segmentSender =
                    `🪬 <b>Em biết gì vể ngài?</b>\n` +
                    formatUserSegment({
                        user: message.from,
                        includeLang: true,
                    }) +
                    "\n";

                let segmentPositioning = `\n🗺 <b>Đây là đâu?</b>\n` + `- Phân loại chat: ${chatType} | Chat ID: ${chatId}\n`;
                if (topicId) segmentPositioning += `- Có chia topic?: True | Topic ID: ${topicId}\n`;

                const segmentServer =
                    `\n🛰 <b>Nơi nào chứa em?</b>\n` +
                    `- IP: ${ip} | Quốc gia: ${country}\n` +
                    `- Colo (Máy chủ vật lý): ${colo} | ISP: ${asnOrg}\n` +
                    `- ID phiên bản triển khai cuối: <code>${versionId}</code>\n`;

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

                const segmentTips = `\n\n${SYSTEM_DIALOGS.tips} ${COMMAND_SPECIFICS.info.tips1}`;

                infoText = segmentSender + segmentPositioning + segmentServer + segmentPermissions.trimEnd() + segmentTips;
            }

            // ===== send info =====
            const payload = {
                chat_id: chatId,
                text: infoText,
                parse_mode: "HTML",
                reply_markup: replyMarkup,
            };
            if (isRealReply) payload.reply_parameters = { message_id: message.message_id };
            if (threadId) payload.message_thread_id = threadId;

            await callTelegramApi("sendMessage", payload, env);
        })(),
    );
    return new Response("OK", { status: 200 });
}
