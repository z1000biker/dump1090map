#!/usr/bin/env python3
"""
SDRangel CORS Proxy
Reads aircraft data from SDRangel and serves it with CORS enabled
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import urllib.request
import urllib.error

SDRANGEL_URL = "http://localhost:8091"
PROXY_PORT = 8082

class CORSProxyHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/aircraft.json':
            try:
                # Fetch from SDRangel
                url = f"{SDRANGEL_URL}/sdrangel/featureset/0/feature/0/report"
                with urllib.request.urlopen(url) as response:
                    data = json.loads(response.read())
                
                # Convert SDRangel format to dump1090-like format
                aircraft_list = []
                if 'adsbDemodReport' in data and 'aircraft' in data['adsbDemodReport']:
                    for plane in data['adsbDemodReport']['aircraft']:
                        if 'latitude' in plane and 'longitude' in plane:
                            aircraft_list.append({
                                'hex': plane.get('icao', plane.get('address', 'UNKNOWN')),
                                'flight': plane.get('flight', plane.get('callsign', '')),
                                'lat': plane.get('latitude'),
                                'lon': plane.get('longitude'),
                                'altitude': plane.get('altitude', 0),
                                'track': plane.get('heading', 0),
                                'speed': plane.get('speed', 0)
                            })
                
                result = {
                    'aircraft': aircraft_list,
                    'messages': len(aircraft_list)
                }
                
                # Send response with CORS
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(result).encode())
                
            except urllib.error.URLError as e:
                self.send_error(502, f"SDRangel not reachable: {e}")
            except Exception as e:
                self.send_error(500, f"Error: {e}")
        else:
            self.send_error(404, "Not found")
    
    def log_message(self, format, *args):
        # Print log messages
        print(f"[PROXY] {format % args}")

if __name__ == '__main__':
    server = HTTPServer(('localhost', PROXY_PORT), CORSProxyHandler)
    print(f"SDRangel CORS Proxy running on http://localhost:{PROXY_PORT}")
    print(f"Fetching data from {SDRANGEL_URL}")
    print("Press Ctrl+C to stop")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nProxy stopped")
