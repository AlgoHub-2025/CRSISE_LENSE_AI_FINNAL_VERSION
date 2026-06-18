import urllib.request
import json

url = "http://127.0.0.1:8000/api/test-smtp"
req = urllib.request.Request(url, method="POST")

try:
    with urllib.request.urlopen(req) as response:
        print("STATUS:", response.status)
        print("BODY:", response.read().decode())
except urllib.error.HTTPError as e:
    print("HTTP ERROR:", e.code, e.read().decode())
except Exception as e:
    print("ERROR:", e)
