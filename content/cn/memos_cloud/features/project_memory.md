---
title: 项目记忆 Project Memory
desc: 为团队项目建立共享记忆，将成员与 Agent 的会话按主题整理为现状、决策、经验与演变轨迹。
---

## 1. 什么是项目记忆？

项目记忆（Project Memory，记忆种类取值 `project`）以项目空间（Space，简称空间）为单位，用于沉淀团队在项目中持续推进的工作内容。与按用户隔离的个人记忆不同，项目记忆按工作事项组织：同一空间内的成员共享一份项目记忆，任一成员的 Agent 均可检索到其他成员已确定的结论、最新进展和实践经验。

:::note
适用场景

- **多人跨 Agent 协作**：多名成员使用不同 Agent 推进同一项目时，共享已确认的方案、进展与问题，避免人工重复转述；
- **长周期工作追踪**：对于跨会话、跨天推进的事项，持续记录阶段结论、变更原因及当前进展；
- **任务交接与续作**：新成员或新 Agent 接手工作时，读取对应主题即可掌握当前进度、后续计划及既有决策依据。

:::

一个项目空间对应一份项目记忆，空间下包含多个主题（Topic）。每个主题对应一项可独立讨论、持续推进的工作，例如某个功能模块或一项技术规范。主题由 MemOS 根据会话内容自动新建或归类，接入方无需预先定义。

## 2. 核心概念

### 2.1 项目空间（Space）

项目空间是项目记忆的存储与隔离边界，归属于当前 API Key 对应的项目，其他项目无法访问。空间须通过 `create/space` 显式创建，创建成功后由 MemOS 生成并返回一个 `space_id`，后续读写与检索均围绕该 ID 进行。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `space_id` | string | 空间 ID，由 MemOS 在创建时生成且不可更改 |
| `space_name` | string | 空间名称，不要求唯一，例如「MemOS 云服务」 |
| `instructions` | string | 项目指令，未设置时为 `null` |
| `create_time` | string | 创建时间，ISO 8601 格式 |
| `update_time` | string | 最近更新时间，ISO 8601 格式 |

**项目指令**（`instructions`）用于为空间预先配置项目背景与整理规范，例如项目概述、术语口径、结论判定标准以及不纳入项目记忆的内容范围。MemOS 整理该空间的项目记忆时将参考此指令；指令本身不作为项目记忆写入，也不会出现在检索结果中。

### 2.2 主题（Topic）

主题承载某项工作在项目记忆中的完整上下文，由 `topic_` 开头的 `id` 标识。同一空间可包含多个主题，同一项工作在跨会话、跨成员推进时会持续合并更新至对应主题。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 主题 ID，由 MemOS 在新建时生成且不可更改 |
| `space_id` | string | 所属空间 ID |
| `topic_name` | string | 主题名称，概括该项工作，例如「数据库选型」 |
| `topic_summary` | string | 主题摘要，简要概括该工作的目标与背景 |
| `topic_description` | string | 工作现状，描述当前方案、推进进度及后续计划，按当前状态而非时间顺序组织 |
| `create_time` | string | 创建时间，ISO 8601 格式 |
| `update_time` | string | 最近更新时间，ISO 8601 格式 |
| `sources` | array | 来源会话列表，每项包含 `conversation_id`、`message_id`、`user_id`（数组）和 `agent_id` |

主题下的条目分为决策、经验与演变轨迹三类，分别存放在 `decisions`、`experiences` 和 `timeline` 中。检索接口仅返回与当前查询相关的条目，读取主题接口则返回全部条目。

### 2.3 条目

三类条目采用统一的基础结构，并通过 `id` 前缀区分类型：决策以 `decision_` 开头，经验以 `experience_` 开头，演变轨迹以 `timeline_` 开头。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 条目 ID，前缀标识条目类型 |
| `content` | string | 条目正文内容 |
| `time` | string | 发生时间，ISO 8601 格式 |
| `update_time` | string | 最近更新时间，ISO 8601 格式 |
| `user_ids` | array | 相关成员 ID 列表（作出决策、总结经验或推进进展的成员），取自写入时的 `user_id` |
| `sources` | array | 条目出处列表，包含 `conversation_id`、`message_id`、`quote` 和 `content` |

各类型条目的补充字段如下：

| 类型 | 补充字段 | 说明 |
| --- | --- | --- |
| 决策 `decisions` | `history` | 历次被取代的决策记录，按时间由早到晚排列；每项包含 `content`、`time`、`user_ids`、`reason`、`sources` 和 `change_sources` |
| 决策 `decisions` | `conflicts` | 其他成员提出但尚未达成一致的不同结论；每项包含 `content`、`time`、`user_ids` 和 `sources`，不包含 `reason` |
| 经验 `experiences` | `task_intent`、`exp_status`、`confidence`、`lifecycle`、`card`、`version` | 依次表示任务意图、经验状态、置信度、生命周期、结构化经验卡片及版本；`sources` 中保存完整证据，涵盖成员、时间与消息内容 |
| 演变轨迹 `timeline` | 无 | 记录关键工作产出的状态演进，例如初稿完成、评审、定稿及发布 |

### 2.4 使用限制

| 限制项 | 说明 |
| --- | --- |
| 项目指令长度 | `instructions` 上限为 10,000 字符 |
| 单次操作空间数 | `add/message` 与 `search/memory` 中的 `space_ids` 每次最多传入 20 个空间 ID |
| 消息类型与处理模式 | 写入项目记忆时不支持图片和文件消息，且始终采用异步处理（忽略 `async_mode` 设置） |
| 过滤字段 | 检索与读取项目记忆时，`filter` 仅支持 `create_time` 和 `update_time` |

## 3. 工作流程

```mermaid
sequenceDiagram
    autonumber
    actor User as 团队成员
    participant App as AI 产品 / 接入方
    participant Mem as MemOS 云服务

    User->>App: 在项目中开启项目记忆
    App->>Mem: create/space
    Mem-->>App: space_id
    User->>App: 在项目中推进工作
    App->>Mem: add/message（allow_memory_view 包含 project）
    Mem-->>App: task_id
    App->>Mem: get/status
    Mem-->>App: 整理完成，返回主题 ID
    Note over User,Mem: 其他成员后续继续推进该工作
    User->>App: 发起新任务或打开会话
    App->>Mem: search/memory（include_memory_view 包含 project）
    Mem-->>App: 返回相关主题、决策与经验
    App-->>User: 展示或注入相关上下文，继续推进
    User->>App: 查看项目概览
    App->>Mem: get/memory（space_id）
    Mem-->>App: 返回主题与条目
```

1. **创建空间**：成员在项目中开启项目记忆后，接入方调用 `create/space` 创建项目空间，并保存返回的 `space_id`。
2. **写入会话**：成员在应用中讨论方案、推进工作；本轮对话结束时，接入方调用 `add/message` 将消息写入对应空间。
3. **异步整理**：MemOS 在后台将会话内容归类并整理至空间内的主题，接入方可通过 `get/status` 查询整理状态。
4. **检索续作**：其他成员发起任务或新会话时，接入方调用 `search/memory` 检索相关主题，将既有结论、进展和经验注入上下文。
5. **查看与清理**：接入方可通过 `get/memory` 读取空间下的主题与条目用于概览展示，需要清理时调用 `delete/memory` 或 `delete/space`。

## 4. 使用示例

### 4.1 创建项目空间

调用 `create/space` 创建项目空间。`space_name` 为必填项，`instructions` 为选填项。创建成功后，MemOS 将返回生成的 `space_id`，后续读写与检索均使用该 ID。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "space_name": "MemOS 云服务",
    "instructions": "本项目为 MemOS 云服务研发项目。\n记录决策与进展时，统一使用「项目空间」「主题」等术语。\n仅记录已确认落地的方案与结论，未定稿的规划讨论不作为最终结论写入。"
}

res = requests.post(
    f"{BASE_URL}/create/space",
    headers={"Authorization": f"Token {API_KEY}"},
    json=data
)
print(res.json())
```

```bash [Curl]
curl --request POST \
  --url https://memos.memtensor.cn/api/openmem/v1/create/space \
  --header 'Authorization: Token YOUR_API_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "space_name": "MemOS 云服务",
    "instructions": "本项目为 MemOS 云服务研发项目。\n记录决策与进展时，统一使用「项目空间」「主题」等术语。\n仅记录已确认落地的方案与结论，未定稿的规划讨论不作为最终结论写入。"
  }'
```

::

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
    "space_name": "MemOS 云服务",
    "instructions": "本项目为 MemOS 云服务研发项目。\n记录决策与进展时，统一使用「项目空间」「主题」等术语。\n仅记录已确认落地的方案与结论，未定稿的规划讨论不作为最终结论写入。",
    "create_time": "2026-11-17T10:00:00+08:00",
    "update_time": "2026-11-17T10:00:00+08:00"
  }
}
```

项目空间的查询、更新与删除接口详见 [Update Space](/cn/api_docs/project_memory/update_space)、[Get Space](/cn/api_docs/project_memory/get_space)、[List Spaces](/cn/api_docs/project_memory/list_space) 及 [Delete Space](/cn/api_docs/project_memory/delete_space)。

### 4.2 写入项目记忆

调用 `add/message` 写入会话消息。写入项目记忆须注意以下要求：

- `allow_memory_view` 须显式包含 `"project"`；仅包含 `"project"` 时只整理项目记忆，不生成个人记忆。
- `user_id` 和 `space_ids` 为必填项，其中 `space_ids` 为本次写入的目标空间 ID 数组。
- 建议在消息中传入 `role_id`、`role_name` 和 `chat_time`，便于归属成员、区分发言人及判断结论的时间先后。
- 请求受理后接口立即返回 `task_id` 与 `status`，后续可通过 `get/status` 查询整理结果。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "user_id": "user_a",
    "agent_id": "claude-code",
    "conversation_id": "claude-code:dc00c5d9",
    "allow_memory_view": ["project"],
    "space_ids": ["6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20"],
    "messages": [
        {
            "role": "user",
            "role_id": "user_a",
            "role_name": "成员A",
            "chat_time": "2026-11-17 10:05:00",
            "content": "经过技术方案对比，项目记忆存储最终选定 PostgreSQL，以满足向量检索需求；MySQL 不符合该要求。"
        },
        {
            "role": "assistant",
            "chat_time": "2026-11-17 10:06:00",
            "content": "已记录该决策：项目记忆存储选用 PostgreSQL。"
        }
    ]
}

res = requests.post(
    f"{BASE_URL}/add/message",
    headers={"Authorization": f"Token {API_KEY}"},
    json=data
)
print(res.json())
```

```bash [Curl]
curl --request POST \
  --url https://memos.memtensor.cn/api/openmem/v1/add/message \
  --header 'Authorization: Token YOUR_API_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "user_id": "user_a",
    "agent_id": "claude-code",
    "conversation_id": "claude-code:dc00c5d9",
    "allow_memory_view": ["project"],
    "space_ids": ["6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20"],
    "messages": [
      {
        "role": "user",
        "role_id": "user_a",
        "role_name": "成员A",
        "chat_time": "2026-11-17 10:05:00",
        "content": "经过技术方案对比，项目记忆存储最终选定 PostgreSQL，以满足向量检索需求；MySQL 不符合该要求。"
      },
      {
        "role": "assistant",
        "chat_time": "2026-11-17 10:06:00",
        "content": "已记录该决策：项目记忆存储选用 PostgreSQL。"
      }
    ]
  }'
```

::

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "success": true,
    "task_id": "pm_7c21e9a4-1b2d-4f3e-9a8c-0d5e6f7a8b9c",
    "status": "running"
  }
}
```

### 4.3 查询整理状态

调用 `get/status` 查询异步写入任务的执行进度。任务完成后，`memory_views.project.memory_ids` 将返回本次新增或更新的主题 ID 列表。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "task_id": "pm_7c21e9a4-1b2d-4f3e-9a8c-0d5e6f7a8b9c"
}

res = requests.post(
    f"{BASE_URL}/get/status",
    headers={"Authorization": f"Token {API_KEY}"},
    json=data
)
print(res.json())
```

```bash [Curl]
curl --request POST \
  --url https://memos.memtensor.cn/api/openmem/v1/get/status \
  --header 'Authorization: Token YOUR_API_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "task_id": "pm_7c21e9a4-1b2d-4f3e-9a8c-0d5e6f7a8b9c"
  }'
```

::

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "task_id": "pm_7c21e9a4-1b2d-4f3e-9a8c-0d5e6f7a8b9c",
    "status": "completed",
    "memory_views": {
      "project": {
        "memory_ids": ["topic_3e8d10"]
      }
    }
  }
}
```

### 4.4 检索项目记忆

每轮对话开始时可调用 `search/memory` 检索项目记忆，相关参数说明如下：

- `include_memory_view` 须显式包含 `"project"`。
- `user_id` 和 `space_ids` 为必填项。同一空间内各成员写入的主题均会参与检索，不会按 `user_id` 限制为个人记忆。
- 检索结果通过 `project_detail_list` 返回，包含 `topics`、`decisions`、`experiences`、`timelines` 等列表。
- 主题中的 `content` 字段为摘要，`topic_description` 字段为当前现状；条目仅返回与 `query` 相关的部分，其中决策条目同时附带 `history` 与 `conflicts`。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "user_id": "user_b",
    "query": "项目记忆存储为什么选用 PostgreSQL？当前进展如何？",
    "conversation_id": "codex:019a4e7d",
    "space_ids": ["6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20"],
    "include_memory_view": ["project"],
    "memory_limit_number": 5
}

res = requests.post(
    f"{BASE_URL}/search/memory",
    headers={"Authorization": f"Token {API_KEY}"},
    json=data
)
print(res.json())
```

```bash [Curl]
curl --request POST \
  --url https://memos.memtensor.cn/api/openmem/v1/search/memory \
  --header 'Authorization: Token YOUR_API_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "user_id": "user_b",
    "query": "项目记忆存储为什么选用 PostgreSQL？当前进展如何？",
    "conversation_id": "codex:019a4e7d",
    "space_ids": ["6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20"],
    "include_memory_view": ["project"],
    "memory_limit_number": 5
  }'
```

::

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "project_detail_list": {
      "topics": [
        {
          "id": "topic_3e8d10",
          "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
          "topic_name": "数据库选型",
          "topic_description": "项目记忆存储采用 PostgreSQL，已完成向量检索接入。后续计划：补充容量压测。",
          "content": "选定 PostgreSQL 作为项目记忆存储方案",
          "create_time": "2026-11-17T10:00:00+08:00",
          "update_time": "2026-11-20T10:00:00+08:00",
          "user_ids": ["user_a"],
          "relativity": 0.92,
          "sources": [
            {
              "conversation_id": "claude-code:dc00c5d9",
              "message_id": "m-1"
            }
          ]
        }
      ],
      "decisions": [
        {
          "id": "decision_7b1f20",
          "topic_id": "topic_3e8d10",
          "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
          "content": "项目记忆存储选用 PostgreSQL。",
          "create_time": "2026-11-17T10:06:00+08:00",
          "user_ids": ["user_a"],
          "relativity": 0.95,
          "sources": [
            {
              "conversation_id": "claude-code:dc00c5d9",
              "message_id": "m-1"
            }
          ],
          "history": [
            {
              "content": "暂定使用 MySQL",
              "create_time": "2026-11-16T09:00:00+08:00",
              "user_ids": ["user_a"],
              "reason": "需支持向量检索能力"
            }
          ],
          "conflicts": []
        }
      ],
      "experiences": [],
      "timelines": [],
      "episodes": [],
      "messages": []
    }
  }
}
```

### 4.5 读取主题与条目

项目记忆提供以下三种读取方式：前两种调用 `POST /get/memory`（对应请求参数互斥，每次仅可选其一），第三种调用 `GET /get/memory/{memory_id}`。

| 读取方式 | 接口与参数 | 返回结果 |
| --- | --- | --- |
| 按空间读取主题 | `POST /get/memory`，传入 `space_id` | `topic_detail_list`：该空间的主题列表，每个主题包含全部条目与来源会话 |
| 按主题读取条目 | `POST /get/memory`，传入 `topic_id` 与 `type`（`decision`、`experience` 或 `timeline`） | `entry_detail_list`：指定类型的分页条目列表 |
| 按 ID 读取单条 | `GET /get/memory/{memory_id}`，`memory_id` 传入主题 ID 或条目 ID | 单个主题或单条条目详情 |

按空间读取时，主题按 `update_time` 倒序排列并支持分页，响应中返回 `total`、`size`、`current` 和 `pages`。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
    "page": 1,
    "size": 10
}

res = requests.post(
    f"{BASE_URL}/get/memory",
    headers={"Authorization": f"Token {API_KEY}"},
    json=data
)
print(res.json())
```

```bash [Curl]
curl --request POST \
  --url https://memos.memtensor.cn/api/openmem/v1/get/memory \
  --header 'Authorization: Token YOUR_API_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
    "page": 1,
    "size": 10
  }'
```

::

响应示例（部分条目字段已省略）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "topic_detail_list": [
      {
        "id": "topic_3e8d10",
        "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
        "topic_name": "数据库选型",
        "topic_summary": "确定选用 PostgreSQL 作为项目记忆的存储与检索数据库。",
        "topic_description": "项目记忆存储采用 PostgreSQL，已完成向量检索接入。后续计划：补充容量压测。",
        "create_time": "2026-11-17T10:00:00+08:00",
        "update_time": "2026-11-20T10:00:00+08:00",
        "sources": [
          {
            "conversation_id": "claude-code:dc00c5d9",
            "message_id": "m-1",
            "user_id": ["user_a"],
            "agent_id": "claude-code"
          }
        ],
        "decisions": [
          {
            "id": "decision_7b1f20",
            "content": "项目记忆存储选用 PostgreSQL。",
            "time": "2026-11-17T10:06:00+08:00",
            "update_time": "2026-11-17T10:06:00+08:00",
            "user_ids": ["user_a"],
            "sources": [
              {
                "conversation_id": "claude-code:dc00c5d9",
                "message_id": "m-1",
                "quote": "项目记忆存储最终选定 PostgreSQL",
                "content": "经过技术方案对比，项目记忆存储最终选定 PostgreSQL，以满足向量检索需求；MySQL 不符合该要求。"
              }
            ],
            "history": [],
            "conflicts": []
          }
        ],
        "experiences": [],
        "timeline": []
      }
    ],
    "total": 1,
    "size": 10,
    "current": 1,
    "pages": 1
  }
}
```

按主题读取条目时，向 `POST /get/memory` 传入 `topic_id` 和 `type`（请求体示例）：

```json
{
  "topic_id": "topic_3e8d10",
  "type": "decision",
  "page": 1,
  "size": 10
}
```

按 ID 读取单条记录时，调用 `GET /get/memory/{memory_id}`。传入主题 ID 返回主题详情，传入条目 ID 则返回对应条目并通过 `topics` 数组标明所属主题：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "id": "decision_7b1f20",
    "topics": [
      {
        "topic_id": "topic_3e8d10",
        "space_id": "6f1c2a8e-0d43-4d9a-9a3b-2f5c8b7e1d20",
        "topic_name": "数据库选型"
      }
    ],
    "content": "项目记忆存储选用 PostgreSQL。",
    "time": "2026-11-17T10:06:00+08:00",
    "update_time": "2026-11-17T10:06:00+08:00",
    "user_ids": ["user_a"],
    "sources": [],
    "history": [],
    "conflicts": []
  }
}
```

### 4.6 删除主题、清空空间与删除空间

| 操作 | 接口 | 请求参数 | 说明 |
| --- | --- | --- | --- |
| 删除指定主题 | `POST /delete/memory` | `memory_ids`: `["topic_..."]` | 删除指定主题及其全部条目 |
| 清空空间的项目记忆 | `POST /delete/memory` | `space_id` | 清空该空间内的全部主题，保留空间本身、空间名称及项目指令 |
| 删除空间 | `POST /delete/space` | `space_id` | 删除空间、项目指令及其全部主题 |

空间删除后，此前已提交但尚未完成的整理任务不会再写回；原始会话消息仍按既有策略保留。

## 5. 相关功能

<!-- markdownlint-disable MD003 MD022 MD023 -->
:::card-group
  :::card
  ---
  icon: i-ri-stack-line
  title: 记忆种类
  to: /cn/memos_cloud/introduction/memory_types
  ---
  了解项目记忆与其他记忆种类的区别
  :::

  :::card
  ---
  icon: i-ri-search-2-line
  title: Search Memory
  to: /cn/api_docs/core/search_memory
  ---
  检索项目记忆及其他记忆，返回相关主题与条目
  :::

  :::card
  ---
  icon: i-ri-message-3-line
  title: Add Message
  to: /cn/api_docs/core/add_message
  ---
  写入会话消息，生成项目记忆
  :::

:::
<!-- markdownlint-enable MD003 MD022 MD023 -->
