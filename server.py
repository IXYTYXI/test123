from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from urllib.parse import urlsplit


WEB_ROOT = Path(__file__).resolve().parent / "web"
ASSETS = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/app.css": ("app.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/favicon.png": ("favicon.png", "image/png"),
}


class CountdownServer(ThreadingHTTPServer):
    def __init__(self, address):
        self.assets = {
            path: (mime_type, (WEB_ROOT / filename).read_bytes())
            for path, (filename, mime_type) in ASSETS.items()
        }
        super().__init__(address, CountdownHandler)


class CountdownHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_resource(with_body=True)

    def do_HEAD(self):
        self.send_resource(with_body=False)

    def send_resource(self, with_body):
        path = urlsplit(self.path).path
        if path == "/healthz":
            mime_type, body = "text/plain; charset=utf-8", b"ok\n"
        elif path in self.server.assets:
            mime_type, body = self.server.assets[path]
        else:
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if with_body:
            self.wfile.write(body)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    with CountdownServer(("0.0.0.0", port)) as server:
        print(f"Countdown listening on port {port}", flush=True)
        server.serve_forever()
