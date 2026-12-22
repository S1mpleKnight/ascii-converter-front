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

The page submits an image as `POST /api/convert/jobs` and polls `GET /api/convert/jobs/{jobId}`. After a successful convert it can download TXT or an image through `POST /api/export`. A short video goes to `POST /api/convert-video`. Video conversion needs FFmpeg on the API machine.

Stack notes: [STACK.md](STACK.md).
