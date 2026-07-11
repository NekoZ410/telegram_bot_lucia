// NEW: src/utils/messages.js

export const SYSTEM_DIALOGS = {
    syntaxErr: "⚠️ <b>Sai cú pháp!</b>",
    syntaxErrNotice: "Vui lòng sử dụng đúng cú pháp:",
    advanced: "🛠 <b>Nâng cao:</b>",
    tips: "💡 <b>Mẹo:</b>",
    replyRequired: "⚠️ Vui lòng <b>Reply (Trả lời)</b> vào tin nhắn bạn muốn thao tác!",
    sysErr: "❌ Lỗi hệ thống:",
    crashErr: "❌ Lỗi hệ thống (Crash):",
    btnUnderstood: "Đã hiểu!",
    autoDelNotice: (sec) => `<b>[Thông báo sẽ tự động xoá sau ${sec}s.]</b>`,
};

export const REACTIONS = {
    success: "👌", // Hoàn thành / Thành công
    error: "😢",   // Lỗi logic / Sai cú pháp / Thiếu dữ kiện
    crash: "😭"    // Ngoại lệ / Lỗi hệ thống / Sập API
};

export const COMMAND_SPECIFICS = {
    start: {
        usage1: "<code>/start</code>",
        desc1: "Lời chào từ hệ thống.",
    },
    help: {
        usage1: "<code>/help</code>",
        desc1: "Hiển thị danh sách lệnh (bảng này).",
        tips1: "Sử dụng phím <b>Tab</b> trên máy tính, hoặc <b>nhấn giữ lệnh</b> trên điện thoại để hoàn thành cú pháp gọi nhưng không gửi đi, để sau đó có thể điền tham số.",
    },
    info: {
        usage1: "<code>/info</code>",
        desc1: "Xem thông tin từ bot.",
    },
    fbfix: {
        usage1: "<code>/fbfix &lt;facebook_url&gt;</code>",
        desc1: "Trả về preview, ảnh hoặc video, kèm thông tin bài viết.",
    },
    // testfbfix: {
    //     usage1: "<code>/testfbfix &lt;facebook_url&gt;</code>",
    //     desc1: "Môi trường thử nghiệm tính năng fbfix.",
    // },
    qr: {
        usage1: "<code>/qr &lt;nội dung&gt;</code>",
        desc1: "Tạo mã QR từ văn bản, có thể thêm logo cá nhân hoá đi kèm.",
        advanced1: "Có thể chèn ảnh tỷ lệ 1:1 (vuông) vào giữa để tạo logo cá nhân hoá (hỗ trợ cả <b>Gửi nhanh</b> và <b>Gửi dưới dạng tài liệu</b>).",
        tips1: "Sử dụng công cụ chỉnh sửa ảnh (crop) có sẵn của Telegram để cắt thành hình vuông trước khi gửi.",
        errTooLong: "❌ <b>Nội dung quá dài!</b>\n\nVui lòng nhập dưới 1000 ký tự.",
        errNotSquare: "❌ <b>Ảnh đính kèm không có tỷ lệ 1:1 (vuông).</b>",
        errFetchTg: "Không thể tải thông tin ảnh từ Telegram.",
        errQcService: "Dịch vụ tạo mã QR từ xa đang quá tải hoặc lỗi.",
    },
    msgdel: {
        usage1: "<code>/msgdel</code>",
        desc1: "Xóa tin nhắn được chọn.",
        usage2: "<code>/msgdel &lt;số/các số cách dấu phẩy, 1-10&gt;</code>",
        desc2: "Xoá các ảnh theo số thứ tự trong album media, chỉ chấp nhận từ 1-10.",
        errCantDelete: "❌ <b>Không thể xoá tin nhắn!</b>",
        errAdminReq: '<i>(Bot cần có quyền Admin "Xoá tin nhắn" nếu đây là tin của người khác).</i>',
    },
};
