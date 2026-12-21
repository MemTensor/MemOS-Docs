```bash
pip install MemoryOS -U
```

```python
import os
import requests
import json

os.environ["MEMOS_API_KEY"] = "YOUR_API_KEY"  # Get from https://memos-dashboard.openmem.net/apikeys/
os.environ["MEMOS_BASE_URL"] = "https://memos.memtensor.cn/api/openmem/v1"

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Token {os.environ['MEMOS_API_KEY']}"
}

# 1. Store a conversation as memory
data = {
    "user_id": "memos_user_123",
    "conversation_id": "0610",
    "messages": [
        {"role": "user", "content": "I've planned to travel to Guangzhou this summer. What chain hotels are available?"},
        {"role": "assistant", "content": "You can consider 7 Days Inn, All Seasons, Hilton, etc."},
        {"role": "user", "content": "I'll choose 7 Days Inn."},
        {"role": "assistant", "content": "Alright, feel free to ask if you need anything else!"}
    ]
}
res = requests.post(
    f"{os.environ['MEMOS_BASE_URL']}/add/message",
    headers=headers,
    data=json.dumps(data)
)
print(f"add result: {res.json()}")

# 2. Recall relevant memories later
data = {
    "query": "I want to travel during National Day. Recommend a city I haven't been to and a hotel I haven't stayed at.",
    "user_id": "memos_user_123"
}
res = requests.post(
    f"{os.environ['MEMOS_BASE_URL']}/search/memory",
    headers=headers,
    data=json.dumps(data)
)
print(f"search result: {res.json()}")
```
