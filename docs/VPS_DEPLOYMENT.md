# Panduan Production Deployment — VOKTRA-Desktop

Dokumen ini menjelaskan dua opsi deployment produksi untuk **VOKTRA-Desktop** (React 19 + Vite 6 + TanStack Router SPA):

1. **Opsi A — Docker + Nginx Alpine + Reverse Proxy HTTPS** (direkomendasikan untuk VPS dengan RAM >= 2 GB).
2. **Opsi B — Host Nginx Static SPA** (direkomendasikan untuk VPS hemat RAM <= 1 GB yang sudah menjalankan Nginx + Node.js 22 tanpa overhead Docker daemon).

Mode default produksi adalah **Standalone Online Streaming** (`VITE_CATALOG_MODE=audius`, `VITE_USE_MOCK_API=true`, `VITE_AUDIUS_API_BASE_URL=https://api.audius.co/v1`), sehingga aplikasi berjalan penuh tanpa backend NestJS.

---

## Prasyarat VPS (Ubuntu / Debian)

- Firewall UFW mengizinkan port `22/tcp`, `80/tcp`, `443/tcp` (jangan buka port `8080` ke publik).
- Domain atau subdomain (contoh: `voktra.1tsmeraffstudio.my.id`) diarahkan via DNS `A` record ke IP publik VPS.

---

## Opsi A: Deploy dengan Docker Compose + Reverse Proxy HTTPS

### 1. Instal Docker Engine & Compose Plugin

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
```

### 2. Clone Repo & Siapkan `.env.production`

```bash
sudo mkdir -p /opt/apps && sudo chown "$USER":"$USER" /opt/apps
git clone https://github.com/1tsMeRaff/VOKTRA-Desktop.git /opt/apps/VOKTRA-Desktop
cd /opt/apps/VOKTRA-Desktop
cp .env.production.example .env.production
```

> **Peringatan keamanan:** Jangan pernah menaruh API secret, token, atau password di variabel `VITE_*` maupun di `Dockerfile`. Seluruh variabel `VITE_*` ditanam ke bundle frontend saat build.

### 3. Deploy Pertama & Update

```bash
chmod +x scripts/deploy-vps.sh
./scripts/deploy-vps.sh
```

Container hanya di-bind ke `127.0.0.1:8080` dengan rootfs `read_only: true`, user non-root `nginx`, dan batas memori `256m`.

### 4. Reverse Proxy HTTPS

- **Caddy (otomatis Let's Encrypt):** Salin `deploy/Caddyfile.example` ke `/etc/caddy/Caddyfile`, sesuaikan domain, lalu `sudo systemctl reload caddy`.
- **Nginx + Certbot:** Salin `deploy/nginx-host-proxy.conf.example` ke `/etc/nginx/sites-available/voktra.conf`, symlink ke `/etc/nginx/sites-enabled/`, lalu jalankan:
  ```bash
  sudo nginx -t && sudo systemctl reload nginx
  sudo certbot --nginx -d voktra.example.com
  ```

---

## Opsi B: Deploy Langsung via Host Nginx (VPS RAM <= 1 GB)

### 1. Clone & Build

```bash
git clone https://github.com/1tsMeRaff/VOKTRA-Desktop.git /opt/apps/VOKTRA-Desktop
cd /opt/apps/VOKTRA-Desktop
cp .env.production.example .env.production
```

### 2. Pasang Snippet Security Headers & Konfigurasi Nginx

```bash
sudo cp deploy/security-headers.conf /etc/nginx/snippets/voktra-security-headers.conf
sudo cp deploy/nginx-host-static.conf.example /etc/nginx/sites-available/voktra.conf
sudo ln -sf /etc/nginx/sites-available/voktra.conf /etc/nginx/sites-enabled/voktra.conf
```

Edit `server_name` pada `/etc/nginx/sites-available/voktra.conf`, lalu jalankan:

```bash
chmod +x scripts/deploy-vps-static.sh
./scripts/deploy-vps-static.sh
```

### 3. Aktifkan HTTPS (setelah DNS A record mengarah ke IP VPS)

```bash
sudo certbot --nginx -d voktra.1tsmeraffstudio.my.id
```

---

## Verifikasi Pasca-Deploy

```bash
curl -i http://127.0.0.1:8080/healthz
curl -I http://127.0.0.1:8080/explore
curl -I http://127.0.0.1:8080/library
curl -I -H "Host: voktra.1tsmeraffstudio.my.id" http://127.0.0.1/
```

Pastikan header berikut muncul di `/` dan `/assets/*`:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy` (kompatibel dengan Audius API, creator nodes `https:`, dan WebAudio `blob:`; `index.html` kini memakai fallback stack `SpotifyMixUI` tanpa memuat Google Fonts, meski directive CSP masih mengizinkan domain tersebut bila kelak dibutuhkan).

---

## Rollback Cepat

```bash
cd /opt/apps/VOKTRA-Desktop
git log -n 5 --oneline
git checkout <commit_sha_sebelumnya>
# Docker:
docker compose --env-file .env.production up -d --build
# Atau Host Nginx Static:
npm ci && npm run build && sudo rsync -a --delete dist/ /var/www/voktra/dist/ && sudo systemctl reload nginx
```
