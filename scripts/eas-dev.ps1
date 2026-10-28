# EAS CLI nạp metro.config.js trong tiến trình của nó nên không nhận `env` của profile
# và không đọc .env -> app.config.js ném SMARTCA_CLIENT_ID_MISSING. Nạp hai biến từ .env ở đây.
$envFile = Join-Path $PSScriptRoot "..\.env"
if (-not (Test-Path $envFile)) { throw "Thiếu $envFile (xem .env.example)" }

foreach ($name in "EXPO_PUBLIC_SMARTCA_ENV", "EXPO_PUBLIC_SMARTCA_CLIENT_ID") {
  $line = Select-String -Path $envFile -Pattern "^\s*$name\s*=" | Select-Object -First 1
  if (-not $line) { throw "Thiếu $name trong .env" }
  $value = ($line.Line -split "=", 2)[1].Trim().Trim('"', "'")
  Set-Item -Path "Env:$name" -Value $value
}

eas build --profile development --platform android @args
