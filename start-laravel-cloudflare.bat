@echo off
setlocal

title Laravel + Cloudflare Tunnel

REM ==========================================================
REM Konfigurasi
REM ==========================================================
set "PORT=8000"
set "CLOUDFLARED=D:\cloudflared\cloudflared.exe"

REM Jalankan script dari direktori project Laravel.
cd /d "%~dp0"

echo.
echo ================================================
echo   Laravel Build + Server + Cloudflare Tunnel
echo ================================================
echo.

REM ==========================================================
REM Validasi awal
REM ==========================================================
if not exist "artisan" (
    echo [ERROR] File artisan tidak ditemukan.
    echo Simpan file BAT ini di direktori utama project Laravel.
    goto :failed
)

if not exist "package.json" (
    echo [ERROR] package.json tidak ditemukan di direktori project.
    goto :failed
)

if not exist "%CLOUDFLARED%" (
    echo [ERROR] cloudflared.exe tidak ditemukan:
    echo         %CLOUDFLARED%
    goto :failed
)

where php >nul 2>&1
if errorlevel 1 (
    echo [ERROR] PHP tidak ditemukan di PATH.
    goto :failed
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm tidak ditemukan di PATH.
    goto :failed
)

REM ==========================================================
REM Build asset frontend (bukan menjalankan Vite dev server)
REM ==========================================================
echo [1/3] Menjalankan npm run build...
call npm run build
if errorlevel 1 (
    echo [ERROR] Build frontend gagal. Server tidak dijalankan.
    goto :failed
)

if not exist "public\build\manifest.json" (
    echo [ERROR] File public\build\manifest.json tidak ditemukan setelah build.
    goto :failed
)

echo.
echo [OK] Build frontend selesai.
echo.

REM ==========================================================
REM Pastikan port belum digunakan
REM ==========================================================
echo Memeriksa port %PORT%...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, %PORT%); try { $listener.Start(); $listener.Stop(); exit 0 } catch { exit 1 }"
if errorlevel 1 (
    echo [ERROR] Port %PORT% sedang digunakan.
    echo Tutup aplikasi/server yang menggunakan port tersebut atau ubah nilai PORT di file BAT.
    goto :failed
)

REM ==========================================================
REM Jalankan Laravel server di jendela CMD terpisah
REM ==========================================================
echo [2/3] Menyalakan Laravel server pada http://127.0.0.1:%PORT% ...
start "Laravel Server" cmd /k "php artisan serve --host=127.0.0.1 --port=%PORT%"

REM Tunggu sampai Laravel benar-benar menerima koneksi.
echo Menunggu Laravel server siap...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline = (Get-Date).AddSeconds(30); $ready = $false; while ((Get-Date) -lt $deadline -and -not $ready) { Start-Sleep -Seconds 1; $client = New-Object System.Net.Sockets.TcpClient; try { $client.Connect('127.0.0.1', %PORT%); $ready = $client.Connected } catch { $ready = $false } finally { $client.Dispose() } }; if (-not $ready) { exit 1 }"
if errorlevel 1 (
    echo [ERROR] Laravel server tidak siap dalam 30 detik.
    echo Periksa jendela Laravel Server untuk melihat pesan error.
    goto :failed
)

echo [OK] Laravel server aktif.
echo.

REM ==========================================================
REM Jalankan Cloudflare Quick Tunnel
REM ==========================================================
echo [3/3] Menyalakan Cloudflare Tunnel...
start "Cloudflare Tunnel" "%CLOUDFLARED%" tunnel --url http://127.0.0.1:%PORT%

echo.
echo ================================================
echo Semua perintah sudah dijalankan.
echo Lihat jendela Cloudflare Tunnel untuk URL publik
echo yang berakhiran .trycloudflare.com.
echo ================================================
echo.
echo Biarkan kedua jendela server dan tunnel tetap terbuka.
pause
exit /b 0

:failed
echo.
echo Proses dihentikan karena terjadi kesalahan.
pause
exit /b 1
