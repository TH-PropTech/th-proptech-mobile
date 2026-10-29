# Build Android trên Windows qua ổ ảo (subst): ninja 1.10 của CMake 3.22.1 không nhận đường dẫn > 260 ký tự
# nên object file của react-native-worklets trong android/app/.cxx vượt giới hạn khi repo nằm sâu.
# autolinking.json và .cxx lưu đường dẫn tuyệt đối, nên khi gốc build đổi (D: <-> ổ ảo) phải dọn cache.
# -Clean: xóa node_modules và cache Android rồi pnpm install (dùng sau khi pull).
param([switch]$Clean)
$ErrorActionPreference = "Stop"

$mobile = Split-Path $PSScriptRoot -Parent
# Map gốc repo chứ không map thẳng mobile, nếu không autolinking không tìm thấy package.json.
$root = Split-Path $mobile -Parent
$mobileName = Split-Path $mobile -Leaf
$marker = Join-Path $mobile "android\.build-root"

$wantNode = (Get-Content (Join-Path $mobile ".nvmrc")).Trim().Split(".")[0]
$haveNode = (node --version).TrimStart("v").Split(".")[0]
if ($wantNode -ne $haveNode) { throw "Cần Node $wantNode.x theo .nvmrc, đang dùng $(node --version)" }

$fs = Get-ItemProperty "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -ErrorAction SilentlyContinue
if ($fs.LongPathsEnabled -ne 1) {
  Write-Warning "Chưa bật LongPathsEnabled (HKLM\SYSTEM\CurrentControlSet\Control\FileSystem), git/gradle có thể lỗi đường dẫn dài."
}

# Dùng lại ổ đã map vào $root (lần trước bị ngắt giữa chừng hoặc map tay); nếu không có thì ưu tiên ổ lần trước
# để khỏi build lại native, cuối cùng lấy ổ trống đầu tiên từ Z: lùi về.
$existing = subst | Where-Object { $_ -match '^([A-Z]:)\\: => (.+)$' -and $Matches[2].TrimEnd('\') -eq $root.TrimEnd('\') } |
  ForEach-Object { $_.Substring(0, 2) } | Select-Object -First 1
$previous = if (Test-Path $marker) { (Get-Content $marker).Trim() }
$ownsDrive = -not $existing
$drive = $existing
if (-not $drive) {
  $free = [char[]](90..68) | ForEach-Object { "$($_):" } | Where-Object { -not (Test-Path "$_\") }
  $drive = if ($previous -in $free) { $previous } else { $free | Select-Object -First 1 }
  if (-not $drive) { throw "Không còn ký tự ổ trống để subst" }
  subst $drive $root
  if ($LASTEXITCODE -ne 0) { throw "subst $drive $root thất bại" }
}

$buildDir = "$drive\$mobileName"
Write-Host "Build qua $buildDir (=> $mobile)"
Push-Location $buildDir
try {
  $caches = "android\build", "android\app\.cxx", "android\app\build"
  if ($Clean) {
    Remove-Item -Recurse -Force (@("node_modules") + $caches) -ErrorAction SilentlyContinue
    pnpm install
    if ($LASTEXITCODE -ne 0) { throw "pnpm install thất bại" }
  } elseif ($previous -ne $drive -and (Test-Path "android\build")) {
    Write-Host "Gốc build đổi ($previous -> $drive), dọn cache autolinking và .cxx"
    Remove-Item -Recurse -Force $caches -ErrorAction SilentlyContinue
  }

  pnpm run android @args
} finally {
  # android/ do expo prebuild tạo, chỉ ghi marker khi nó đã tồn tại để không chặn prebuild.
  if (Test-Path "android") { Set-Content -Path "android\.build-root" -Value $drive }
  Pop-Location
  if ($ownsDrive) { subst $drive /d }
}
