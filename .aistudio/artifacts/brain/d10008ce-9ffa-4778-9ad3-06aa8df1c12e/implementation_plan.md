# Góc Riêng – Kế Hoạch Nâng Cấp Cloud SQL Dùng Chung & Kiểm Thử Toàn Diện

Nâng cấp toàn bộ hệ thống lưu trữ của **Góc Riêng – My Private Space** sang **Cloud SQL (PostgreSQL)** dùng chung để đồng bộ tức thì mọi dữ liệu (tài khoản, bài viết, bình luận, ảnh, ghi âm, thư viện nhạc và cấu hình giao diện) giữa bản Dev Preview, bản Shared App và mọi phiên đăng nhập, đồng thời kiểm thử và khắc phục toàn diện các lỗi backend, frontend, bảo mật và đồng bộ mà vẫn bảo toàn nguyên vẹn tài khoản và dữ liệu hiện có.

## User Review & Critical Decisions

> [!IMPORTANT]
> **Các quyết định đã chốt và bước xác nhận tiếp theo:**
> - **Cơ sở dữ liệu dùng chung**: Chuyển sang **Cloud SQL (PostgreSQL)** kết hợp **Drizzle ORM** và đồng bộ đa máy chủ. Khi bạn phê duyệt kế hoạch, hệ thống sẽ kiểm tra điều kiện dự án và hiển thị hộp thoại xác nhận khởi tạo Cloud SQL (và cấu hình xác thực liên kết theo chuẩn nền tảng). Nếu dự án không khả dụng Cloud SQL theo chính sách nền tảng, hệ thống sẽ thông báo rõ và chuyển sang phương án dự phòng phù hợp.
> - **Phạm vi kiểm thử & sửa lỗi**: Toàn bộ backend, frontend, bảo mật và đồng bộ dữ liệu Admin – User.
> - **Bảo toàn dữ liệu hiện có**: Giữ nguyên tài khoản quản trị hiện tại (`nghia` – `dtc245160052@ictu.edu.vn`), bài viết công khai hiện có, nhật ký và cấu hình trang, tự động di chuyển an toàn sang PostgreSQL.

## 1. Overview & Core Concept

- **Mục tiêu cốt lõi**: Giải quyết triệt để tình trạng tách dữ liệu giữa môi trường Dev (`ais-dev`) và Shared App (`ais-pre`) bằng một nguồn dữ liệu **Cloud SQL PostgreSQL** duy nhất cho cả dữ liệu quan hệ lẫn tệp phương tiện (ảnh, avatar, ghi âm, nhạc hệ thống).
- **Đối tượng sử dụng**:
  - **Quản trị viên (Admin)**: Quản lý người dùng, kiểm duyệt bài viết công khai, tải lên/sắp xếp thư viện nhạc dùng chung, tùy chỉnh giao diện và cấu hình gửi OTP qua Gmail SMTP.
  - **Thành viên (Member) & Khách (Guest)**: Đọc bài cộng đồng, nghe nhạc nền, viết nhật ký công khai hoặc riêng tư tuyệt đối, ghi âm tâm sự, đổi avatar/hồ sơ và tương tác theo thời gian thực.
- **Giá trị mang lại**: Admin đăng bài, xóa bài, tải nhạc ở bất kỳ phiên hoặc đường dẫn nào (`ais-dev` hay `ais-pre`) thì phía User đều nhận được dữ liệu đồng nhất, không cần đăng xuất hay tải lại trang thủ công.

## 2. User Experience & Visual Design

- **Luồng trải nghiệm chính**:
  - **Đăng nhập & Khôi phục tài khoản**: Hỗ trợ đăng nhập nhanh bằng tài khoản Google (liên kết tự động với tài khoản hiện có theo email xác thực) song song với đăng nhập Email/Mật khẩu hiện tại và luồng Quên mật khẩu qua mã OTP Gmail 6 chữ số.
  - **Không gian viết & Đọc cộng đồng**: Trang chủ hiển thị nổi bật từ Cộng đồng, trình phát nhạc dùng chung ở cạnh dưới và nút Làm mới tức thì; trang Cộng đồng hỗ trợ lọc theo tab (Mới nhất, Nổi bật, Yêu thích, Đã lưu), tìm kiếm, thả tim, lưu bài và bình luận trực tiếp.
  - **Không gian riêng tư**: Nhật ký riêng tư, bản nháp và bản ghi âm chỉ hiển thị cho chính chủ nhân trong trang Kỷ niệm / Tâm sự bằng giọng nói; mọi tài khoản khác (kể cả Admin) đều không thể truy cập.
- **Ngôn ngữ thẩm mỹ & Rà soát giao diện**:
  - *Phong cách*: Tối giản, tĩnh lặng theo phong cách tạp chí giấy ấm (`Warm Paper` `#FAF8F3` ở chế độ sáng và `#171614` ở chế độ tối) kết hợp sắc xanh rêu trầm (`#5B6E52` / `#9CB092`) làm điểm nhấn chính theo tỷ lệ 60-30-10.
  - *Kiểu chữ & Phân cấp*: Tiêu đề serif `Playfair Display` (cân dòng `text-wrap: balance`), nội dung `Be Vietnam Pro` dễ đọc, số liệu và thời lượng dùng `JetBrains Mono` dạng `tabular-nums`.
  - *Kiểm soát chất lượng hiển thị*: Thanh điều hướng trên giữ đúng 3 vùng gọn một hàng không xuống dòng, loại bỏ các thẻ pill trang trí dư thừa cho metadata (chỉ dùng chữ tinh gọn ngăn cách bằng dấu `·`), đảm bảo ảnh bị lỗi luôn có khung dự phòng chỉn chu và kiểm tra tương phản sáng/tối ở mọi bảng quản trị, hộp thoại và biểu mẫu.
- **Phản hồi tương tác**: Thông báo toast nhẹ nhàng, trạng thái tải skeleton/spinner rõ ràng cho mọi thao tác bất đồng bộ, và cảnh báo rõ nếu bài viết đang đọc bị tác giả chuyển riêng tư hoặc bị Admin gỡ bỏ.

## 3. Key Product Decisions & Trade-Offs

- **Lưu trữ cơ sở dữ liệu dùng chung trên Cloud SQL (PostgreSQL) với Drizzle ORM**:
  - *Giải pháp*: Chuyển toàn bộ 19 bảng dữ liệu sang PostgreSQL dùng chung qua connection pool (`pg` + `drizzle-orm/node-postgres`) cấu hình theo biến môi trường `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` và quản trị lược đồ bằng Drizzle Kit (`SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`).
  - *Lý do*: PostgreSQL trên Cloud SQL là một dịch vụ độc lập bên ngoài container, nên cả bản Dev Preview và bản Shared App (cũng như khi mở rộng nhiều phiên bản chạy song song) đều đọc và ghi trên cùng một cơ sở dữ liệu thật.
  - *Phương án đã cân nhắc*: Giữ SQLite nội bộ (`data/goc-rieng.db`) tuy đơn giản nhưng gắn chặt vào ổ đĩa riêng của từng container nên không thể chia sẻ giữa Dev và Shared App.
- **Lưu trữ tệp phương tiện (ảnh, avatar, ghi âm, nhạc) đồng bộ qua PostgreSQL kết hợp bộ nhớ đệm an toàn**:
  - *Giải pháp*: Lưu nội dung nhị phân của ảnh, avatar, bản ghi âm và file nhạc hệ thống vào cột `bytea` trong PostgreSQL (trong giới hạn dung lượng chặt chẽ hiện có) kèm hỗ trợ HTTP Range (`206 Partial Content`) khi phát nhạc/ghi âm, đồng thời giữ tương thích đọc tệp cũ trên đĩa nếu còn.
  - *Lý do*: Nếu chỉ đưa bảng SQL lên Cloud SQL mà ảnh và nhạc vẫn nằm trên ổ đĩa cục bộ của `ais-dev`, thì phía `ais-pre` vẫn gặp lỗi `404` khi hiển thị avatar, ảnh bài viết hoặc phát nhạc Admin tải lên.
- **Đồng bộ xuyên container (WebSocket + Polling phiên bản DB)**:
  - *Giải pháp*: Giữ WebSocket tức thì (<1 giây) cho các máy khách nối vào cùng phiên máy chủ, đồng thời lưu bộ đếm phiên bản `sync_versions` (`community`, `music`, `site`, `profile`) ngay trong PostgreSQL và kiểm tra định kỳ mỗi 6 giây (kèm kiểm tra ngay khi chuyển tab hoặc có mạng trở lại).
  - *Lý do*: Khi Admin thao tác ở container `ais-dev` còn User mở `ais-pre`, sự kiện WebSocket không tự nhảy qua ranh giới 2 container, nên cơ chế đối chiếu `sync_versions` từ PostgreSQL dùng chung đảm bảo User tự động nhận bài viết, bình luận, nhạc và avatar mới chỉ sau vài giây mà không cần F5.
- **Xác thực kép (Google Sign-In theo chuẩn Cloud SQL + Bảo toàn Email/Mật khẩu & Gmail SMTP OTP)**:
  - *Giải pháp*: Tích hợp Firebase Auth (Google Sign-In) liên kết theo `uid` và email đã xác minh với bảng `users` trong PostgreSQL, đồng thời giữ nguyên hệ thống đăng nhập Email/Mật khẩu (`scrypt` + bảng `sessions`) và quên mật khẩu OTP qua Gmail SMTP để tài khoản hiện tại của bạn vẫn đăng nhập được bình thường bằng cả hai cách.

## 4. Technical Architecture & Data Strategy

### Sơ đồ kiến trúc dùng chung & đồng bộ đa môi trường

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│   Phiên Admin (Dev / Web)    │        │  Phiên User (Shared / Web)   │
│  React SPA + WebSocket +     │        │  React SPA + WebSocket +     │
│  Sync Polling (6s / focus)   │        │  Sync Polling (6s / focus)   │
└──────────────┬───────────────┘        └──────────────┬───────────────┘
               │ HTTPS / WSS                           │ HTTPS / WSS
               ▼                                       ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Express API & Realtime Server                      │
│  • Auth Middleware (Firebase ID Token + Session Bearer/Cookie)       │
│  • Async Route Error Guard (Ngăn treo request / lọt lỗi nội bộ)      │
│  • Privacy Guard (Cô lập tuyệt đối nhật ký & ảnh riêng tư)           │
│  • Media & Range Streamer + Gmail SMTP OTP Mailer                    │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ Drizzle ORM + pg Pool (Object Config)
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                 Cloud SQL (PostgreSQL) Dùng Chung                    │
│  • Người dùng & Phiên: users, sessions, user_follows                 │
│  • Nội dung & Tương tác: diary_entries, diary_drafts,                │
│    entry_comments, entry_likes, comment_likes, entry_bookmarks,      │
│    content_reports, notifications, notification_cooldowns            │
│  • Media & Âm thanh: media_files (bytea), voice_recordings (bytea),  │
│    site_playlists, site_music_tracks (bytea), music_tracks           │
│  • Hệ thống & Đồng bộ: site_settings, admin_logs,                    │
│    password_reset_otps/cooldowns/logs, sync_versions                 │
└──────────────────────────────────────────────────────────────────────┘
```

### Ánh xạ dữ liệu & Chuyển đổi an toàn

- **Tập thực thể chính**:
  - `users`: Dùng `id` (UUID) làm khóa chính ổn định để giữ nguyên toàn bộ khóa ngoại hiện có của tài khoản `nghia`, bổ sung cột `firebaseUid` (unique, nullable) để liên kết tài khoản Google Sign-In qua email xác thực.
  - `diary_entries`, `diary_drafts`, `entry_comments`, `entry_likes`, `comment_likes`, `entry_bookmarks`, `user_follows`, `content_reports`: Toàn bộ nhật ký công khai, riêng tư, bản nháp và tương tác cộng đồng đều dùng kiểu dữ liệu chuẩn PostgreSQL (`text`, `integer`, `boolean`, `bytea`, `timestamp` / ISO text đồng nhất) và chỉ mục tối ưu.
  - `media_files`, `voice_recordings`, `site_music_tracks`: Lưu metadata kèm cột `fileData` (`bytea`) và `thumbData` (`bytea`) để phục vụ ảnh, avatar và stream nhạc/ghi âm đồng nhất trên mọi container.
  - `sync_versions`: Lưu số phiên bản tăng dần cho 4 phạm vi (`community`, `music`, `site`, `profile`), tăng tự động mỗi khi có thay đổi để các container khác tự đồng bộ.
- **Bảo mật & An toàn dữ liệu**:
  - Toàn bộ thông tin nhạy cảm (`SQL_*`, `SMTP_*`, khóa phiên) chỉ tồn tại ở biến môi trường máy chủ (`process.env`), không lộ ra frontend hoặc mã lỗi API.
  - Mọi truy vấn PostgreSQL đều sử dụng API truy vấn tham số hóa chuẩn của Drizzle ORM và cơ chế xử lý lỗi 2 lớp (ẩn chi tiết schema/kết nối ở tầng DB, trả thông báo tiếng Việt rõ ràng ở tầng API).
  - Mọi route bảo vệ đều xác thực phía máy chủ (Firebase ID token hoặc session token) và kiểm tra quyền sở hữu chặt chẽ: nhật ký riêng tư, bản nháp, ghi âm và ảnh riêng tư chỉ trả về cho đúng chủ sở hữu; ngay cả Quản trị viên cũng nhận mã `403` nếu truy cập nội dung riêng tư của thành viên khác.
- **Kế hoạch di chuyển & Kiểm thử sau triển khai**:
  - Tạo bản sao lưu SQLite an toàn trước khi di chuyển, đẩy lược đồ lên Cloud SQL và kiểm tra lại cấu trúc qua `information_schema.columns`.
  - Di chuyển toàn bộ dữ liệu hiện có từ SQLite (tài khoản `nghia`, bài viết công khai `"1"`, cấu hình website, nhật ký hệ thống nếu có) sang PostgreSQL theo chế độ chống trùng lặp (`onConflictDoNothing`).
  - Chạy kiểm tra biên dịch TypeScript (`tsc --noEmit`), build production (`vite build`) và kịch bản kiểm thử thực tế với 2 phiên độc lập (Admin & User) trên cả hai đường dẫn/container: đăng nhập, đăng/xóa bài, bình luận, tải & phát nhạc có Range, đổi avatar, đặt lại mật khẩu, cô lập nhật ký riêng tư và xác nhận không mất dữ liệu sau tải lại trang.
