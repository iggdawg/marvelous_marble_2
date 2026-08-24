import http.server
import socketserver
import os

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)
    
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

    def log_message(self, format, *args):
        # Concise logging
        print(f"{self.address_string()} - {format % args}")

class ReusableServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

    def handle_error(self, request, client_address):
        # Suppress noisy client disconnect/abort errors
        pass

if __name__ == '__main__':
    with ReusableServer(('0.0.0.0', PORT), Handler) as httpd:
        print(f'Serving on port {PORT}...')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
