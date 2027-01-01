# Docker

The app is static files. The image holds a built version, and its container
copies that into a folder of the server and ends. Nginx is not a part of this
repository: it is set up on the server.

| Folder  | For                            |
| ------- | ------------------------------ |
| `dev/`  | the server of the `dev` branch |
| `prod/` | the server of `main`           |

On your own computer use `npm run dev`, or `npm run build && npm run preview`
for the built app.

## Publish a version

```bash
# then push it to the registry
docker build -t <image>:<tag> \
  --build-arg VITE_OPERATOR_NAME="<who runs the site>" \
  --build-arg VITE_OPERATOR_EMAIL="<address for questions about data>" .
cp docker/prod/.env.example docker/prod/.env   # on the server, once; set the values
docker compose -f docker/prod/docker-compose.yml run --rm web
```

The operator is named on the privacy page, `/privacy`. Without both arguments the
page says that it is a draft: do not open such a site to players.

To go back, set the earlier `WEB_TAG` and run it again. Publish the backend
first. Files of earlier versions stay in `assets/`, because open pages may still
load them; old ones can be deleted by date.

## What the app needs from Nginx

- HTTPS: the session cookie is `Secure`.
- For an address without a file answer with `/index.html`, but with 404 in
  `/assets/`.
- Pass `/api/` and `/socket.io/` on to the backend, from the same origin. The
  second one is a WebSocket: `Upgrade` and `Connection` headers and a long
  `proxy_read_timeout`.
- `Cache-Control: no-cache` for `index.html`; files in `/assets/` never change
  and can be cached for a year.
- Keep the query out of the access log: links in emails carry `?token=`.
- A Content-Security-Policy that works with the app: `default-src 'self';
img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri
'none'; form-action 'self'; frame-ancestors 'none'`.
