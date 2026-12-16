"""CAPSULE field kit 038 · local server. Run: python3 serve.py   (Python 3.8+, no packages needed)
Serves this folder on http://localhost:8038/press/ and opens it. To test on an iPhone on the same Wi-Fi network,
run  python3 serve.py --lan  and open the printed address in Safari on the phone."""
import http.server,functools,socket,sys,webbrowser,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
lan="--lan" in sys.argv;host="0.0.0.0" if lan else "127.0.0.1";port=8038
class H(http.server.SimpleHTTPRequestHandler):
  extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,".mjs":"text/javascript",".js":"text/javascript",".woff2":"font/woff2",".json":"application/json"}
  def end_headers(self):self.send_header("Cache-Control","no-store");super().end_headers()
  def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer((host,port),H)
url=f"http://localhost:{port}/press/"
print("CAPSULE field kit 038 serving",url)
if lan:
  s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM)
  try:s.connect(("10.255.255.255",1));ip=s.getsockname()[0]
  except Exception:ip="<this computer's address>"
  finally:s.close()
  print(f"On the iPhone (same Wi-Fi): http://{ip}:{port}/press/")
else:webbrowser.open(url)
print("Stop with Ctrl+C.")
try:srv.serve_forever()
except KeyboardInterrupt:pass
