# Docker

Sources checked: 22 December 2026.

This repository builds a static Vite page and serves it with nginx. The production image is `Dockerfile` plus `nginx.conf` and `.dockerignore`. The home-server Compose overlay lives in the neighboring `ascii-image-converter` repository.

## Official build practices

Docker documentation recommends:

- a multi-stage build: compile in one stage, copy only runtime files into the final image;
- named stages with `AS` and `COPY --from=<stage>`;
- a trusted, small base image; a Node image for the Vite build and an nginx image to serve `dist`;
- `.dockerignore` so `node_modules`, `dist`, git metadata, and docs stay out of the build context;
- a pinned base-image version;
- rebuilding images so the base layers pick up updates.

## How this image is built

- stage `build` on `node:22.24.0-alpine` runs `npm ci` and `npm run build` (`tsc -b` then `vite build`);
- final stage on `nginx:1.30.9-alpine` copies `dist` to `/usr/share/nginx/html`;
- `nginx.conf` is copied to `/etc/nginx/conf.d/default.conf`;
- `/api/` is reverse-proxied to `http://api:8080`, so the browser stays on one origin;
- nginx forwards `Host` and `X-Forwarded-Host` as `$http_host`, including a non-default port;
- nginx forwards `X-Forwarded-Proto` from the incoming header when Cloudflare or another proxy already set it, and otherwise uses `$scheme`;
- nginx resolves `api` at request time through Docker DNS `127.0.0.11`, so the web container can start before the API hostname is cached;
- `client_max_body_size` is `52m` to match the API multipart limit;
- Cloudflare Tunnel makes `cloudflared` the TCP peer, so nginx restores the visitor address from `CF-Connecting-IP` with `ngx_http_realip_module`; `set_real_ip_from` trusts only loopback and private/Docker nets, so a public client cannot spoof that header;
- `limit_req` allows POST `/api/` at 2 r/s per restored visitor IP with burst 8, and other `/api/` methods at 20 r/s with burst 40; `limit_conn` caps 20 connections per visitor IP; excess requests return 429 Problem Details;
- `proxy_read_timeout` and `proxy_send_timeout` are `300s` because image jobs and export can run longer than the nginx default of 60s;
- `VITE_API_BASE_URL` stays empty in the image, so requests go to the current origin.

Do not put secrets in the image or in `VITE_*` variables. Those values are bundled into the client.

## Sources

- Building best practices: https://docs.docker.com/build/building/best-practices/
- Multi-stage builds: https://docs.docker.com/build/building/multi-stage/
- Official nginx image: https://hub.docker.com/_/nginx
- Official Node image: https://hub.docker.com/_/node
- Vite production build: https://vite.dev/guide/
- nginx `proxy_pass`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass
- nginx `client_max_body_size`: https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size
- nginx `ngx_http_realip_module`: https://nginx.org/en/docs/http/ngx_http_realip_module.html
- Cloudflare visitor IP headers: https://developers.cloudflare.com/fundamentals/reference/http-headers/
- Restoring visitor IPs: https://developers.cloudflare.com/support/troubleshooting/restoring-visitor-ips/restoring-original-visitor-ips/
