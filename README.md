# ascii-converter-front

Browser client for the ASCII image converter.

Backend: neighboring repository `ascii-image-converter`.

## Run

Conversion needs both the backend API and this page running.

Start the API from `ascii-image-converter` first. On Windows PowerShell, if `docker` is not on PATH:

```powershell
$env:Path = "C:\Program Files\Docker\Docker\resources\bin;" + $env:Path
docker compose up --build
```

The API listens at `http://localhost:8080`.

Then from this repository:

```powershell
npm install
npm run dev
```

The page opens at `http://localhost:5173`. During development Vite proxies `/api` to `http://localhost:8080`.

The page submits an image as `POST /api/convert/jobs` and polls `GET /api/convert/jobs/{jobId}`. After a successful convert it can download TXT from the shown ASCII, or download an image by submitting `POST /api/export/jobs` with the convert job id, polling `GET /api/export/jobs/{exportJobId}`, then fetching `GET /api/export/jobs/{exportJobId}/file`. The original file is not uploaded again for image download.

## Home server

For a home server, do not run `npm run dev`. Build and serve this page from the API repository Compose overlay. Clone both repositories as siblings, then from `ascii-image-converter`:

```bash
docker compose -f compose.yaml -f compose.home.yaml up --build -d
```

The production image builds the Vite page and serves it with nginx. nginx proxies `/api` to the API container, so the browser uses one origin. Behind Cloudflare Tunnel, nginx restores the visitor address from `CF-Connecting-IP` when the TCP peer is loopback or a private/Docker net. nginx limits POST `/api/` to 2 requests per second per visitor IP with burst 8, GET `/api/` to 20 requests per second with burst 40, and 20 concurrent connections per visitor IP. Excess requests return HTTP 429 Problem Details with code `rate-limited`. Application overload and unfinished jobs stay HTTP 409 with their own Problem Details codes. The default published port is `80`. Details, Windows commands, and `.env` overrides are in the API README.

Local development still uses `npm run dev` on `http://localhost:5173`.

Stack notes: [STACK.md](STACK.md).
