# Push notification (mobile)

Tài liệu cài đặt và kiểm thử push cho app mobile. Thiết kế nằm ở
`openspec/changes/notification-improvements/` (thư mục gốc của repo cha).

Phạm vi hiện tại: **chỉ push** (Expo push qua FCM V1). Mobile chưa có
WebSocket, nên khi app đang mở, số chưa đọc được làm mới khi có push đến hoặc
khi app trở lại hoạt động.

## 1. Luồng hoạt động

1. Người dùng đăng nhập → `usePushRegistration` (gắn trong `AppProvider`) xin
   quyền, lấy Expo push token theo EAS `projectId`, gửi
   `POST /notifications/push-tokens` kèm `platform`.
2. Backend lưu token (collection `push_tokens`, unique `(userId, token)`). Một
   token chỉ thuộc một user: đăng ký lại bằng user khác sẽ xóa bản ghi của user cũ.
3. Khi có thông báo mới, backend gửi push theo lô qua `expo-server-sdk`. Token
   bị Expo báo `DeviceNotRegistered` sẽ bị xóa.
4. Chạm push → mở màn `/notifications` (kể cả khi app đã tắt hẳn).
5. Đăng xuất → app gọi `DELETE /notifications/push-tokens/:token` (token được
   `encodeURIComponent`) **trước** khi xóa phiên. Không có mạng thì chờ tối đa
   15 giây rồi mới xóa token đăng nhập; giao diện thoát ngay.

Push không bao giờ làm hỏng việc lưu thông báo: mọi lỗi (thiếu quyền, máy ảo,
thiếu `projectId`, lỗi mạng, lỗi Expo) chỉ ghi log.

## 2. Cấu hình hiện có

| Mục                   | Giá trị / vị trí                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Expo account (owner)  | `th-proptech` (`app.json` → `owner`)                                                           |
| EAS project           | `@th-proptech/th-proptech-mobile`                                                              |
| EAS `projectId`       | `9b5cc11a-c714-4e44-a386-30a45a01024e` (`app.json` → `extra.eas.projectId`; không phải secret) |
| Package Android / iOS | `vn.thproptech.mobile`                                                                         |
| Plugin                | `expo-notifications` trong `app.json`                                                          |
| Thư viện              | `expo-notifications` `^57.0.24` (Expo SDK 57); backend `expo-server-sdk`                       |
| Build profile         | `development` trong `eas.json` (development client, APK, `EXPO_PUBLIC_SMARTCA_ENV=DEMO`)       |
| Kênh Android          | `default` (tạo khi đăng ký, độ ưu tiên MAX)                                                    |

`google-services.json` bị gitignore (không nằm trong git). `app.config.js` đọc
đường dẫn từ biến `GOOGLE_SERVICES_JSON` khi build trên EAS và dùng
`./google-services.json` khi chạy local.

## 3. Thiết lập một lần (đã làm cho Android)

Dùng **Windows PowerShell riêng**, không dùng khung `!` của Claude Code (Git Bash
đọc sai đường dẫn `\` và các lệnh EAS hỏi tương tác).

Mọi lệnh EAS đọc `app.config.js`, nên cần hai biến SmartCA trong phiên terminal,
nếu không báo `SMARTCA_CLIENT_ID_MISSING`:

```powershell
cd D:\Workspace\th-proptech\salmon\mobile
$env:EXPO_PUBLIC_SMARTCA_CLIENT_ID="<client id SmartCA>"
$env:EXPO_PUBLIC_SMARTCA_ENV="DEMO"
```

1. **Project EAS:** do `owner` đã đặt cố định, `eas init` mới không chọn nhầm tài
   khoản. Không dùng `--force` khi chưa đặt `owner` (nó chọn tài khoản mặc định
   `ngonhuthuy1234`).
2. **Firebase:** thêm app Android với package `vn.thproptech.mobile`, tải
   `google-services.json` vào `mobile/` (đã gitignore). Kiểm tra `package_name`
   trong file khớp package trên.
3. **Biến trên EAS** (môi trường `development`):
   ```powershell
   npx eas-cli env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment development --visibility sensitive
   npx eas-cli env:create --name EXPO_PUBLIC_SMARTCA_CLIENT_ID --value $env:EXPO_PUBLIC_SMARTCA_CLIENT_ID --environment development --visibility sensitive
   npx eas-cli env:list development
   ```
   `env:create` báo deprecated (nên dùng `env:set`) nhưng vẫn chạy. Giá trị hiện
   `*****` vì `sensitive`. Biến `EXPO_PUBLIC_*` bị nhúng vào bản build nên không
   đặt secret thật vào loại biến này.
4. **Keystore Android:** `npx eas-cli credentials` → Android → `development` →
   Keystore → **Set up a new keystore** (chỉ làm một lần).
5. **Khóa FCM V1:** tải service account JSON từ Firebase (Project settings →
   Service accounts → Generate new private key), rồi
   `npx eas-cli credentials` → Android → `development` → **Google Service
   Account** → **Set up a Google Service Account Key for Push Notifications
   (FCM V1)** → nhập đường dẫn file. Không chọn "Legacy" (FCM cũ đã ngừng).
   File JSON này là **secret thật**: để ngoài repo, không dán vào chat, không
   commit. Sau khi tải lên EAS không cần giữ trong thư mục dự án.

iOS chưa thiết lập: cần tài khoản Apple Developer trả phí (khóa APNs do EAS tạo
khi build iOS).

## 4. Build và chạy

```powershell
cd D:\Workspace\th-proptech\salmon\mobile
.\scripts\eas-dev.ps1
```

- Script nạp `EXPO_PUBLIC_SMARTCA_ENV` và `EXPO_PUBLIC_SMARTCA_CLIENT_ID` từ `.env`
  (EAS CLI không đọc `.env` nên nếu gọi thẳng `npx eas-cli build` sẽ lỗi
  `SMARTCA_CLIENT_ID_MISSING`), rồi chạy `eas build --profile development
--platform android`. Cần cài `eas-cli` global (`npm i -g eas-cli`).
- Dùng EAS từ thư mục làm việc (không cần commit). Nếu EAS hỏi có commit thay
  đổi chưa commit không thì chọn **No**.
- Cài APK lên **điện thoại thật**. Máy ảo không lấy được push token. Expo Go không
  nhận push từ xa trên Android (từ SDK 53) nên không dùng để test push.
- Chạy server Metro:
  ```powershell
  npx expo start --dev-client
  ```
  (cần hai biến SmartCA trong phiên). Điện thoại cùng Wi-Fi, mở app, chọn server.
- Backend chạy cổng 3001 và điện thoại phải truy cập được (kiểm tra tường lửa
  Windows). Có thể đặt `EXPO_PUBLIC_API_URL` nếu API không ở máy dev.
- Thư mục `mobile/android` local (gitignore) là bản sinh cũ, chưa có plugin
  thông báo. Chỉ cần tạo lại khi build local:
  `npx expo prebuild --clean --platform android`. Mất mọi chỉnh sửa tay trong
  `android/`. Build trên EAS không bị ảnh hưởng.

## 5. Kiểm thử tay

Điều kiện: bản development build trên điện thoại thật, backend chạy, có hai tài
khoản (A nhận push, B tạo sự kiện, ví dụ đặt lịch xem nhà cho A).

| #   | Việc làm                                                     | Kết quả mong đợi                                                                       |
| --- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| 1   | Đăng nhập A, bấm **Cho phép**                                | Collection `push_tokens` có `ExponentPushToken[...]` đúng `userId`, `platform=android` |
| 2   | Đăng nhập lại cùng tài khoản                                 | Vẫn đúng 1 bản ghi (không trùng)                                                       |
| 3   | B tạo thông báo cho A, app A **đang mở**                     | Banner hiện, badge chuông header tăng                                                  |
| 4   | App A ở nền (về màn hình chính)                              | Push ở khay thông báo; chạm → mở `/notifications`                                      |
| 5   | Vuốt tắt hẳn app A rồi gửi                                   | Push đến; chạm → app mở thẳng `/notifications`                                         |
| 6   | Mở app trở lại sau khi có thông báo mới                      | Badge đồng bộ lại                                                                      |
| 7   | Chạm một thông báo chưa đọc                                  | Chấm chưa đọc biến mất, badge giảm                                                     |
| 8   | **Đánh dấu tất cả đã đọc**                                   | Badge về 0                                                                             |
| 9   | Kéo xuống để làm mới; cuộn tới cuối (nhiều hơn 20 thông báo) | Làm mới và tải thêm trang                                                              |
| 10  | Tắt mạng rồi mở màn thông báo                                | Hiện lỗi tiếng Việt và nút **Thử lại**                                                 |
| 11  | Gỡ cài đặt, cài lại, chọn **Từ chối** quyền                  | App dùng bình thường; không có bản ghi token mới                                       |
| 12  | Đăng xuất                                                    | Bản ghi token của A biến mất; thông báo mới không còn push                             |
| 13  | Đăng xuất A, đăng nhập B trên cùng máy                       | Token chỉ còn gắn với B                                                                |
| 14  | Android 13+: kiểm tra quyền thông báo trong Cài đặt          | Quyền do người dùng cấp; thu hồi → không nhận push, app không lỗi                      |

Công cụ tách lỗi: https://expo.dev/notifications gửi thử push tới một token cụ
thể (tách "lỗi backend" khỏi "lỗi thiết bị").

## 6. Xử lý sự cố

| Dấu hiệu                                   | Nguyên nhân thường gặp                                                                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Không có bản ghi trong `push_tokens`       | Chưa cho phép quyền; chạy trên máy ảo; thiếu `projectId`; backend không truy cập được; xem log app: `Push disabled: missing EAS projectId` hoặc `Failed to get Expo push token` |
| Có token nhưng không nhận push             | Chưa tải khóa FCM V1 lên EAS; `google-services.json` không khớp package; mạng điện thoại chặn FCM                                                                               |
| Log backend `Expo rejected a push message` | Xem mã lỗi trong log. `DeviceNotRegistered` thì token đã chết, backend tự xóa                                                                                                   |
| Build lỗi `SMARTCA_CLIENT_ID_MISSING`      | Thiếu biến `EXPO_PUBLIC_SMARTCA_CLIENT_ID` trên EAS hoặc trong phiên terminal                                                                                                   |
| `eas init` báo nhiều account               | Thiếu `owner` trong `app.json` (đã đặt `th-proptech`)                                                                                                                           |
| `cd` lỗi `D:Workspace...`                  | Đang dùng Git Bash: đổi `\` thành `/` (`/d/Workspace/...`) hoặc dùng PowerShell                                                                                                 |
| Push đến nhưng chạm không mở đúng màn      | Chỉ mở `/notifications`; chưa điều hướng theo loại (xem mục 7)                                                                                                                  |

## 7. Giới hạn đã biết / việc còn lại

- Chưa có WebSocket realtime cho mobile (đã quyết định chỉ làm push).
- Chạm thông báo trong danh sách chỉ đánh dấu đã đọc, chưa điều hướng theo
  `type`: `data.link` là đường dẫn web, chưa khớp route mobile. Cần bảng ánh xạ
  loại thông báo → màn mobile.
- Chưa test push trên thiết bị thật và chưa test iOS.
- `app-header.tsx` và `app-provider.tsx` chưa có test riêng (provider được test
  gián tiếp qua `use-push-registration.test.tsx`).
- Lint còn cảnh báo cùng kiểu với phần còn lại của repo (`no-console`,
  `set-state-in-effect`).
- Chưa thiết lập profile `preview` / `production` trong `eas.json`.
