import http.server
import socketserver
import webbrowser
import sys

PORT = 8000
Handler = http.server.SimpleHTTPRequestHandler

print(f"Starting server on port {PORT}...")
print(f"Open your browser to: http://localhost:{PORT}/index.html")

try:
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        # Automatically open browser after starting
        webbrowser.open(f"http://localhost:{PORT}/index.html")
        httpd.serve_forever()
except KeyboardInterrupt:
    print("\nServer stopped.")
    sys.exit(0)
except Exception as e:
    print(f"Error starting server: {e}")
