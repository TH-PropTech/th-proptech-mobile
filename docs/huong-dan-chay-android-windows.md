# Hướng dẫn chạy app mobile (Android) trên Windows

Tài liệu này dành cho máy Windows chạy app `mobile` (Expo SDK 57, React Native 0.86) trên điện thoại Android thật hoặc emulator. Nó đi từ máy trống đến lúc app mở được, gồm cả các lỗi hay gặp.

> **Ba quy tắc quan trọng nhất**
>
> 1. Luôn build từ **đường dẫn thật** (ví dụ `D:\...\mobile`) và **không** build trong ổ ảo (`subst`, như `M:` hay `Z:`).
> 2. `android/local.properties` phải có `cmake.dir` trỏ tới **CMake 3.31.6**. Nếu không, build native sẽ lỗi vì đường dẫn quá dài.
> 3. **Không** chạy hai bản build Gradle cùng lúc.

---

## Mục lục

1. [Dung lượng và mạng cần chuẩn bị](#1-dung-lượng-và-mạng-cần-chuẩn-bị)
2. [Cài đặt một lần cho cả máy](#2-cài-đặt-một-lần-cho-cả-máy)
3. [Chuẩn bị dự án (mỗi bản checkout hoặc worktree)](#3-chuẩn-bị-dự-án-mỗi-bản-checkout-hoặc-worktree)
4. [Chạy app](#4-chạy-app)
5. [Công việc hằng ngày](#5-công-việc-hằng-ngày)
6. [Làm việc với nhiều worktree](#6-làm-việc-với-nhiều-worktree)
7. [Lỗi thường gặp và cách xử lý](#7-lỗi-thường-gặp-và-cách-xử-lý)
8. [Vì sao phải làm như vậy](#8-vì-sao-phải-làm-như-vậy)

---

## 1. Dung lượng và mạng cần chuẩn bị

Cài từ máy trống sẽ **tải về khoảng 4–6 GB** và **chiếm khoảng 15–20 GB ổ cứng**. Nên dùng Wi-Fi ổn định, và **ổ C nên trống ít nhất 25 GB**.

| Thành phần                                       | Tải về (ước tính) | Trên ổ cứng (ước tính)             |
| ------------------------------------------------ | ----------------- | ---------------------------------- |
| Node 22 + pnpm                                   | ~40 MB            | ~100 MB                            |
| Android Studio (kèm JDK)                         | ~1–1,2 GB         | ~3 GB                              |
| SDK Platform 36, Build-Tools, Platform-Tools     | ~200 MB           | ~500 MB                            |
| NDK 27.1.12297006                                | ~1 GB             | ~2,5–4 GB                          |
| CMake 3.31.6                                     | ~40 MB            | ~85 MB                             |
| `node_modules`                                   | ~0,5–1 GB         | ~2–5 GB (gồm cả file build native) |
| Gradle + thư viện Android/Kotlin (lần build đầu) | ~1–1,5 GB         | vài GB, lớn dần theo thời gian     |
| Emulator + system image (_không bắt buộc_)       | ~1,5 GB           | ~5 GB                              |

- Dùng **điện thoại thật cắm USB** thì không cần emulator, tiết kiệm được khá nhiều.
- Chỉ cài **đúng một bản NDK** (`27.1.12297006`).
- Các worktree sau dùng lại cache Gradle và SDK, nên chỉ tốn thêm ít mạng.

---

## 2. Cài đặt một lần cho cả máy

### 2.1. Git

Cài [Git for Windows](https://git-scm.com/download/win), sau đó bật hỗ trợ đường dẫn dài:

```powershell
git config --global core.longpaths true
```

### 2.2. Bật đường dẫn dài cho Windows

Mở **PowerShell bằng quyền Administrator**:

```powershell
Set-ItemProperty HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem LongPathsEnabled 1
```

Khởi động lại máy sau khi chạy lệnh này.

### 2.3. Node.js 22 và pnpm

Dự án yêu cầu Node **22.x** (xem `mobile/.nvmrc`) và pnpm **11.5.3** (xem `packageManager` trong `package.json`). `.npmrc` bật `engine-strict`, nên sai phiên bản Node là cài thư viện sẽ bị chặn ngay.

1. Cài Node 22 LTS từ [nodejs.org](https://nodejs.org/), hoặc dùng `nvm-windows` / `fnm`.
2. Bật corepack để dùng đúng bản pnpm:

```powershell
node -v              # phải là v22.x
corepack enable
corepack pnpm -v     # tự tải và in ra 11.5.3
```

> Luôn dùng **pnpm qua corepack**. Không dùng `npm install` hay `yarn`: dự án cài theo kiểu hoisted và có bước `postinstall` vá `react-native-css-interop`, cài bằng công cụ khác sẽ dễ lỗi NativeWind.

### 2.4. Android Studio, SDK và JDK

1. Cài [Android Studio](https://developer.android.com/studio). JDK 17 (JBR) đã có sẵn bên trong.
2. Mở **Settings → Languages & Frameworks → Android SDK**:
   - Tab **SDK Platforms**: tick **Android 16 (API 36)**.
   - Tab **SDK Tools**: tick **Show Package Details** rồi chọn:
     - **Android SDK Build-Tools** → `36.0.0`
     - **NDK (Side by side)** → **chỉ** `27.1.12297006`
     - **CMake** → `3.31.6`
     - **Android SDK Command-line Tools (latest)**
     - **Android SDK Platform-Tools**
     - **Android Emulator** (chỉ khi cần emulator)
3. Ghi lại đường dẫn **Android SDK Location** (thường là `C:\Users\<tên>\AppData\Local\Android\Sdk`).

### 2.5. Biến môi trường

Mở **Edit the system environment variables → Environment Variables**:

| Biến           | Giá trị                                                                     |
| -------------- | --------------------------------------------------------------------------- |
| `ANDROID_HOME` | Đường dẫn SDK ở bước trên, ví dụ `C:\Users\<tên>\AppData\Local\Android\Sdk` |
| `JAVA_HOME`    | `C:\Program Files\Android\Android Studio\jbr`                               |
| `Path` (thêm)  | `%ANDROID_HOME%\platform-tools`                                             |

Mở **terminal mới** để kiểm tra:

```powershell
adb --version
java -version        # phải là 17.x
echo $env:ANDROID_HOME
```

### 2.6. Kiểm tra CMake 3.31.6

Nếu bước 2.4 chưa cài được CMake, cài bằng dòng lệnh:

```powershell
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" "cmake;3.31.6"
& "$env:ANDROID_HOME\cmake\3.31.6\bin\ninja.exe" --version   # phải là 1.12.x
```

### 2.7. Chuẩn bị điện thoại Android (nếu dùng máy thật)

1. Vào **Cài đặt → Thông tin điện thoại**, chạm 7 lần vào **Số hiệu bản tạo (Build number)** để bật Developer options.
2. Vào **Tùy chọn nhà phát triển**, bật **Gỡ lỗi USB (USB debugging)**. Một số máy như Xiaomi còn cần bật thêm **Cài đặt qua USB**.
3. Cắm cáp, chọn **Cho phép** khi điện thoại hỏi về gỡ lỗi USB.
4. Kiểm tra:

```powershell
adb devices          # phải thấy một dòng có chữ "device"
```

Nếu dòng đó ghi `unauthorized`, mở khóa điện thoại và bấm **Cho phép** trên hộp thoại.

---

## 3. Chuẩn bị dự án (mỗi bản checkout hoặc worktree)

> Một bản checkout hoặc worktree mới sẽ **thiếu 4 thứ đang bị gitignore**: `node_modules`, `.env`, `google-services.json`, `android/`. Làm đủ các bước dưới đây theo **đúng thứ tự**.

### 3.1. Vào thư mục mobile bằng đường dẫn thật

```powershell
cd D:\đường\dẫn\thật\tới\emperor\mobile
```

Không mở dự án qua ổ ảo (`subst`). Gõ `subst` để xem máy có đang map ổ nào không.

Nếu đây là bản checkout của repo gốc `emperor` (mobile là submodule), ở thư mục gốc chạy trước:

```powershell
git submodule update --init mobile
```

### 3.2. Cài thư viện

```powershell
corepack pnpm install
```

Kiểm tra phiên bản thư viện có khớp với Expo SDK không (lệnh này **chỉ kiểm tra, không sửa**):

```powershell
corepack pnpm exec expo install --check
```

> **Không chạy `expo install --fix`.** Lệnh này có thể tự đổi những thư viện đã được ghim phiên bản có chủ ý (`react-native-maps`, `react-native-screens`, `expo-notifications`...).

### 3.3. Thêm các file bí mật

Hai file này **không có trên git**, phải xin từ người trong nhóm:

- `mobile/.env` (có thể copy `.env.example` rồi điền giá trị)
- `mobile/google-services.json`

```powershell
Copy-Item <nơi-lưu>\.env, <nơi-lưu>\google-services.json .
```

### 3.4. Sinh thư mục android và trỏ sang CMake mới

> **Bắt buộc làm trước khi build.** Nếu bỏ qua và chạy luôn `pnpm android`, Expo sẽ tự prebuild rồi build ngay bằng CMake 3.22.1 cũ, và sẽ lỗi đường dẫn dài.

```powershell
corepack pnpm exec expo prebuild --platform android --clean

$sdk = $env:ANDROID_HOME -replace '\\','\\' -replace ':','\:'
Set-Content android\local.properties -Encoding ascii -Value "sdk.dir=$sdk`ncmake.dir=$sdk\\cmake\\3.31.6"

Get-Content android\local.properties
```

Kết quả phải tương tự:

```properties
sdk.dir=C\:\\Users\\<tên>\\AppData\\Local\\Android\\Sdk
cmake.dir=C\:\\Users\\<tên>\\AppData\\Local\\Android\\Sdk\\cmake\\3.31.6
```

> Mỗi lần chạy lại `expo prebuild --clean` hoặc xóa `android/`, file `local.properties` sẽ mất. **Phải ghi lại dòng `cmake.dir`.**

---

## 4. Chạy app

### 4.1. Chạy backend

App gọi API NestJS ở cổng `3001`, nên backend phải chạy trước.

### 4.2. Cấu hình địa chỉ API trong `.env`

**Cách 1: điện thoại cắm USB (khuyên dùng).** Không phụ thuộc IP Wi-Fi:

```powershell
adb reverse tcp:3001 tcp:3001
```

```env
EXPO_PUBLIC_API_URL=http://localhost:3001/api/v1
EXPO_PUBLIC_API_HOST=http://localhost
```

**Cách 2: điện thoại dùng Wi-Fi.** Dùng IP LAN của máy chạy backend (xem bằng `ipconfig`), và hai máy phải chung mạng:

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:3001/api/v1
EXPO_PUBLIC_API_HOST=http://192.168.x.x
```

**Cách 3: Android Emulator.**

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:3001/api/v1
EXPO_PUBLIC_API_HOST=http://10.0.2.2
```

> Sửa `.env` xong phải **khởi động lại Metro** (`pnpm start -c`) thì giá trị mới mới có hiệu lực.

### 4.3. Build và cài app

```powershell
corepack pnpm android
```

- **Lần đầu mất khoảng 5–10 phút** (build C++/Kotlin). Các lần sau nhanh hơn nhiều.
- Lệnh này build APK, cài lên điện thoại, mở Metro (cổng 8081) rồi tự mở app.
- APK nằm ở `android/app/build/outputs/apk/debug/app-debug.apk`.

> App dùng `expo-dev-client` và các module native (maps, webview, notifications), nên **không chạy được bằng Expo Go**. Phải dùng bản dev build như trên.

### 4.4. Xem nhanh giao diện trên web (không cần Android)

```powershell
corepack pnpm web
```

---

## 5. Công việc hằng ngày

| Tình huống                                                         | Lệnh                                                                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Chỉ sửa code JS/TS                                                 | `corepack pnpm start` rồi mở app trên điện thoại, **không cần build lại**                               |
| Máy yếu RAM                                                        | `corepack pnpm start:lite`                                                                              |
| Metro lỗi cache, thiếu module                                      | `corepack pnpm start -c`                                                                                |
| Vừa rút rồi cắm lại cáp USB                                        | `adb reverse tcp:3001 tcp:3001` (thêm `adb reverse tcp:8081 tcp:8081` nếu app không kết nối được Metro) |
| Pull về có đổi `package.json` hoặc `pnpm-lock.yaml`                | `corepack pnpm install` rồi `corepack pnpm android`                                                     |
| Pull về có thêm hoặc đổi thư viện native, đổi `app.json` / plugins | `expo prebuild --platform android --clean`, **ghi lại `cmake.dir`**, rồi `corepack pnpm android`        |
| Kiểm tra trước khi commit                                          | `corepack pnpm check` (typecheck + test + check:lines)                                                  |

Mở menu dev trên điện thoại: lắc máy, hoặc chạy `adb shell input keyevent 82`.

---

## 6. Làm việc với nhiều worktree

- Mỗi worktree mới đều phải làm lại **toàn bộ mục 3**.
- **Lần build đầu của mỗi worktree mất khoảng 5–10 phút**, vì phần native build riêng cho từng `node_modules`.
- **Không build hai worktree cùng lúc.** Máy sẽ quá tải và các Gradle daemon tranh file với nhau.
- **Điện thoại chỉ giữ một bản app.** Mọi worktree dùng chung package `vn.thproptech.mobile`, nên cài từ worktree nào thì bản đó đè lên bản trước.
- **Metro mặc định dùng cổng 8081.** Tắt Metro cũ trước khi chạy worktree khác, hoặc dùng `corepack pnpm start --port 8082`.

---

## 7. Lỗi thường gặp và cách xử lý

| Thông báo lỗi                                                                                   | Nguyên nhân                                                         | Cách xử lý                                                                                                                         |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `this and base files have different roots: Z:\... and D:\...`                                   | Build trong ổ ảo (`subst`)                                          | `cd` sang đường dẫn thật, chạy `corepack pnpm android`. Xóa `android\build`, `android\app\build`, `android\app\.cxx` rồi build lại |
| Lỗi `ninja`, `CMake`, `.cxx`, `path too long`, `No such file or directory` trong phần build C++ | Đang dùng CMake 3.22.1 cũ (ninja 1.10 không đọc được đường dẫn dài) | Cài CMake 3.31.6 và thêm `cmake.dir` vào `android/local.properties` (mục 3.4)                                                      |
| `AAPT: error: resource color/iconBackground not found`, sai package name                        | Thư mục `android/` cũ, lệch so với `app.json`                       | `expo prebuild --platform android --clean` rồi ghi lại `local.properties`                                                          |
| `Unable to delete directory ...` / `Detected multiple Kotlin daemon sessions`                   | Hai bản build chạy cùng lúc                                         | Tắt hết build, chạy `android\gradlew.bat -p android --stop`, rồi build lại một lần                                                 |
| `SDK location not found`                                                                        | Thiếu `ANDROID_HOME` hoặc `local.properties` sai                    | Kiểm tra mục 2.5 và 3.4                                                                                                            |
| `File google-services.json is missing`                                                          | Chưa copy file                                                      | Mục 3.3                                                                                                                            |
| `Unsupported engine` / `ERR_PNPM_UNSUPPORTED_ENGINE`                                            | Sai phiên bản Node                                                  | Dùng Node 22.x                                                                                                                     |
| `Unsupported class file major version` / lỗi JDK                                                | Không dùng JDK 17                                                   | Đặt `JAVA_HOME` tới JBR của Android Studio                                                                                         |
| `adb: no devices/emulators found` / `unauthorized`                                              | Chưa bật USB debugging hoặc chưa bấm Cho phép                       | Mục 2.7                                                                                                                            |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE`                                                            | Trên máy đã có bản app khác chữ ký                                  | `adb uninstall vn.thproptech.mobile` rồi cài lại                                                                                   |
| App mở ra màn hình trắng, không kết nối được dev server                                         | Điện thoại không tới được Metro                                     | `adb reverse tcp:8081 tcp:8081`, hoặc chung Wi-Fi và nhập IP máy trong dev menu                                                    |
| App chạy nhưng gọi API lỗi hoặc Network Error                                                   | `.env` sai IP, backend chưa chạy hoặc firewall chặn cổng 3001       | Mục 4.2. Cho phép Node/cổng 3001 qua Windows Firewall                                                                              |
| Lỗi NativeWind / `react-native-css-interop`                                                     | Cài thư viện không qua pnpm, nên bước vá `postinstall` không chạy   | Xóa `node_modules`, chạy `corepack pnpm install`                                                                                   |
| Gradle báo hết bộ nhớ, `OutOfMemoryError`                                                       | Máy ít RAM                                                          | Tắt bớt ứng dụng, đóng Android Studio khi build bằng dòng lệnh                                                                     |
| Lỗi lạ khi build, `No space left on device`                                                     | Ổ C hết chỗ                                                         | Giải phóng ổ (Gradle cache ở `%USERPROFILE%\.gradle`)                                                                              |

### Khi không rõ nguyên nhân: làm sạch toàn bộ

```powershell
android\gradlew.bat -p android --stop
Remove-Item -Recurse -Force node_modules, android -ErrorAction SilentlyContinue
corepack pnpm install
corepack pnpm exec expo prebuild --platform android --clean
$sdk = $env:ANDROID_HOME -replace '\\','\\' -replace ':','\:'
Set-Content android\local.properties -Encoding ascii -Value "sdk.dir=$sdk`ncmake.dir=$sdk\\cmake\\3.31.6"
corepack pnpm android
```

Nếu vẫn lỗi, gửi cho người hỗ trợ **đoạn log từ dòng `* What went wrong:` trở xuống**.

---

## 8. Vì sao phải làm như vậy

- **Đường dẫn dài:** CMake 3.22.1 mặc định đi kèm ninja 1.10, bản này không đọc được đường dẫn dài hơn 260 ký tự. Khi repo nằm sâu, file build C++ của các thư viện như `react-native-worklets` vượt giới hạn đó. CMake 3.31.6 đi kèm ninja 1.12.1 nên xử lý được, với điều kiện Windows đã bật `LongPathsEnabled`.
- **Không dùng ổ ảo (`subst`):** Expo autolinking phân giải đường dẫn thật của từng thư viện (subst `M:\mobile\node_modules\...` thành `D:\...`), trong khi gốc build vẫn là ổ ảo. Gradle và Kotlin phải so hai đường dẫn nằm trên hai ổ khác nhau, nên báo lỗi `different roots`. Vì vậy dự án đã bỏ script `android:win` (build qua subst).
- **`android/` bị gitignore:** thư mục này do `expo prebuild` sinh ra từ `app.json` và `plugins/`. Khi cấu hình thay đổi mà không sinh lại thì sẽ lệch (sai package, thiếu resource).
