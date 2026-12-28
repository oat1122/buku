"""Local web site for the cases that fetch pages: page_server.py serves cases/pages.py on 127.0.0.1."""
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

from cases.pages import PAGES, PORT, Page


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def _answer(self):
        page = PAGES.get(unquote(urlsplit(self.path).path), Page(b'<title>Nothing here</title>', status=404))
        time.sleep(page.delay)
        self.send_response(page.head_status if self.command == 'HEAD' and page.head_status else page.status)
        self.send_header('Content-Type', page.kind)
        self.send_header('Content-Length', str(page.length or len(page.body)))
        self.send_header('Connection', 'close')
        for name, value in page.headers.items():
            self.send_header(name, value)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(page.body)
        self.close_connection = True

    do_GET = do_HEAD = _answer

    def log_message(self, *args):  # pylint: disable=arguments-differ
        pass


def start():
    """Serves the pages from a background thread; call shutdown() on the result."""
    site = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=site.serve_forever, daemon=True).start()
    return site


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
