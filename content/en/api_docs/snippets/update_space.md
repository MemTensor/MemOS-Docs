::code-group
```python [Python (HTTP)]
import os
import requests
import json

os.environ["MEMOS_API_KEY"] = "YOUR_API_KEY"
os.environ["MEMOS_BASE_URL"] = "https://memos.memtensor.cn/api/openmem/v1"

data = {
  "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
  "instructions": "Product development project for MemOS Cloud"
}
headers = {
  "Content-Type": "application/json",
  "Authorization": f"Token {os.environ['MEMOS_API_KEY']}"
}
url = f"{os.environ['MEMOS_BASE_URL']}/update/space"

res = requests.post(url=url, headers=headers, data=json.dumps(data))

print(f"result: {res.json()}")
```
```bash [Curl]
curl --request POST \
  --url https://memos.memtensor.cn/api/openmem/v1/update/space \
  --header 'Authorization: Token YOUR_API_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
  "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
  "instructions": "Product development project for MemOS Cloud"
}'
```
::
