---
title: 项目记忆 Project Memory
desc: 为团队项目建立共享记忆，把成员与 Agent 的会话按主题整理成现状、决策、经验与演变轨迹。
---

## 1. 什么是项目记忆？

项目记忆（Project Memory，记忆种类取值 `project`）以项目空间（Space）为单位，汇总团队在项目中持续推进的工作。与按用户分别保存的个人记忆不同，项目记忆按工作内容组织：同一空间内的成员共享同一份项目记忆，任一成员的 Agent 都能检索到其他人已经确定的结论、最新进展与经验。

项目记忆适合以下场景：

- **上下文分散在不同成员和 Agent 中**：同一项工作由多人使用不同 Agent 推进，彼此的会话互不可见，只能人工转述方案、进展和问题。
- **同一项工作跨会话、跨天推进**：需要持续记录已经确定的结论、结论变更的原因与当前进展。
- **成员或 Agent 接手工作**：新接手的 Agent 读取相关主题，即可了解这项工作做到哪、下一步做什么、之前为什么这样定。

一个项目空间对应一份项目记忆，包含多个主题（Topic），每个主题对应一项可以单独讨论、持续推进的工作，例如一个功能、一个模块、一项规范。主题由 MemOS 根据会话内容自动归类或新建，接入方无需预先定义。

## 2. 核心概念

### 2.1 项目空间（Space）

项目空间是项目记忆的存放范围，属于当前 API Key 对应的项目，其他项目不可见。空间通过 `create/space` 显式创建，`space_id` 由 MemOS 生成，创建后即可在空间中检索和写入项目记忆。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `space_id` | string | 空间 ID，由 MemOS 在创建时生成，之后不变 |
| `space_name` | string | 空间名称，不要求唯一，如「MemOS 云服务」 |
| `instructions` | string | 项目指令，未设置时为 `null` |
| `create_time` | string | 创建时间，ISO 8601 格式 |
| `update_time` | string | 最近一次更新时间，ISO 8601 格式 |

**项目指令（`instructions`）** 是接入方为空间预先制定的项目背景与规范，例如项目介绍、统一术语、哪些内容算已确定、哪些内容不写入。MemOS 整理该空间的项目记忆时以指令为背景，指令本身不写入项目记忆，也不会作为检索结果返回。

### 2.2 主题（Topic）

主题是项目记忆中一项工作的完整上下文，以 `topic_` 开头的 `id` 标识。一个空间可以包含多个主题，同一项工作跨会话、跨成员持续更新到同一个主题。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 主题 ID，由 MemOS 在新建时生成，之后不变 |
| `space_id` | string | 所属空间 ID |
| `topic_name` | string | 主题名称，概括这项工作，如「数据库选型」 |
| `topic_summary` | string | 摘要，一句话说明这项工作做什么、为什么做 |
| `topic_description` | string | 现状，说明当前做法、当前进展与后续计划，按状态组织，不按时间罗列 |
| `create_time` | string | 创建时间，ISO 8601 格式 |
| `update_time` | string | 最近一次更新时间，ISO 8601 格式 |
| `sources` | array | 来源会话，每项包含 `conversation_id`、`message_id`、`user_id`（数组）与 `agent_id` |

主题的条目分为决策、经验与演变轨迹三类，分别保存在 `decisions`、`experiences`、`timeline` 中。检索结果只返回与本次查询相关的条目，读取主题时返回全部条目。

### 2.3 条目

三类条目使用相同的结构，以 `id` 前缀区分类型：决策为 `decision_`，经验为 `experience_`，演变轨迹为 `timeline_`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 条目 ID，前缀标识类型 |
| `content` | string | 条目内容 |
| `time` | string | 发生时间，ISO 8601 格式 |
| `update_time` | string | 最近一次更新时间 |
| `user_ids` | array | 作出决定、总结经验或推进进展的成员，取自写入时的 `user_id` |
| `sources` | array | 条目出处，包含 `conversation_id`、`message_id`、`quote`、`content` |

各类型的补充字段：

| 类型 | 补充字段 | 说明 |
| --- | --- | --- |
| 决策 `decisions` | `history` | 被取代的历次内容，按时间由早到晚排列，每项包含 `content`、`time`、`user_ids`、`reason`、`sources` 与 `change_sources` |
| 决策 `decisions` | `conflicts` | 其他成员给出、尚未认可的不同结论，每项包含 `content`、`time`、`user_ids` 与 `sources`，不包含原因 |
| 经验 `experiences` | `task_intent`、`exp_status`、`confidence`、`lifecycle`、`card`、`version` | 经验的意图、状态、置信度、生命周期、结构化卡片与版本，`sources` 为完整证据，包含成员、时间与消息内容 |
| 演变轨迹 `timeline` | 无 | 记录工作产出的状态变化，如初稿完成、评审、定稿与发布 |

## 3. 工作流程

```mermaid
sequenceDiagram
    autonumber
    actor User as 用户
    participant App as 接入方
    participant Mem as MemOS 云服务

    User->>App: 在项目中开启项目记忆
    App->>Mem: create/space
    Mem-->>App: space_id
    User->>App: 在项目中推进工作
    App->>Mem: add/message（allow_memory_view 包含 project）
    Mem-->>App: task_id
    App->>Mem: get/status
    Mem-->>App: 整理完成，返回主题 ID
    Note over User,Mem: 其他用户之后继续推进这项工作
    User->>App: 发起新任务或打开会话
    App->>Mem: search/memory（include_memory_view 包含 project）
    Mem-->>App: 相关主题、决策与经验
    App-->>User: 展示或注入相关内容，继续工作
    User->>App: 查看项目看板
    App->>Mem: get/memory（space_id）
    Mem-->>App: 主题与条目
```

1. **创建空间**：用户在项目中开启项目记忆后，接入方调用 `create/space` 为项目创建空间，保存返回的 `space_id`。
2. **用户推进工作**：用户在接入方应用中讨论方案、推进工作，接入方在本轮结束时调用 `add/message`，将本轮会话写入对应空间。
3. **整理完成**：MemOS 将本轮内容整理到空间中的主题，接入方通过 `get/status` 确认整理完成。
4. **检索与继续工作**：其他用户开始任务或打开会话时，接入方调用 `search/memory` 检索相关主题，将结论、进展与经验作为上下文提供给用户。
5. **查看与删除**：用户在项目看板中通过 `get/memory` 查看主题与条目，删除内容时调用 `delete/memory` 或 `delete/space`。

## 4. 快速开始

### 4.1 创建项目空间

调用 `create/space` 创建空间。`space_name` 必填，`instructions` 选填，创建成功后返回 MemOS 生成的 `space_id`，后续读写项目记忆均使用该 ID。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "space_name": "MemOS 云服务",
    "instructions": "MemOS 云服务的产品研发项目。\n统一使用「项目空间」「主题」等术语。\n不把规划稿写成已实现能力。"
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
    "instructions": "MemOS 云服务的产品研发项目。\n统一使用「项目空间」「主题」等术语。\n不把规划稿写成已实现能力。"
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
    "instructions": "MemOS 云服务的产品研发项目。\n统一使用「项目空间」「主题」等术语。\n不把规划稿写成已实现能力。",
    "create_time": "2026-11-17T10:00:00+08:00",
    "update_time": "2026-11-17T10:00:00+08:00"
  }
}
```

空间的查询、修改与删除见 [Update Space](/cn/api_docs/project_memory/update_space)、[Get Space](/cn/api_docs/project_memory/get_space)、[List Spaces](/cn/api_docs/project_memory/list_space) 与 [Delete Space](/cn/api_docs/project_memory/delete_space)。

### 4.2 写入项目记忆

调用 `add/message` 写入会话消息。写入项目记忆时：

- `allow_memory_view` 必须显式包含 `"project"`，只包含 `project` 时只整理项目记忆，不生成个人记忆。
- `user_id` 与 `space_ids` 必填，`space_ids` 为本次写入的空间 ID 数组。
- 消息建议传入 `role_id`、`role_name` 与 `chat_time`，用于记录成员、区分发言人与判断结论先后。
- 写入受理后返回 `task_id` 与 `status`，整理结果通过 `get/status` 查询。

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
            "role_name": "用户A",
            "chat_time": "2026-11-17 10:05:00",
            "content": "项目记忆库对比后选定 PostgreSQL，需要向量检索，MySQL 不满足。"
        },
        {
            "role": "assistant",
            "chat_time": "2026-11-17 10:06:00",
            "content": "已记录决策：项目记忆库使用 PostgreSQL。"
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
        "role_name": "用户A",
        "chat_time": "2026-11-17 10:05:00",
        "content": "项目记忆库对比后选定 PostgreSQL，需要向量检索，MySQL 不满足。"
      },
      {
        "role": "assistant",
        "chat_time": "2026-11-17 10:06:00",
        "content": "已记录决策：项目记忆库使用 PostgreSQL。"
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

调用 `get/status` 查询写入任务。任务完成后，`memory_views.project.memory_ids` 返回本次新增或更新的主题 ID。

```json
{
  "task_id": "pm_7c21e9a4-1b2d-4f3e-9a8c-0d5e6f7a8b9c"
}
```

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

每轮开始时调用 `search/memory`。检索项目记忆时：

- `include_memory_view` 必须显式包含 `"project"`。
- `user_id` 与 `space_ids` 必填，同一空间内不同成员写入的主题共同参与检索，不按 `user_id` 收窄为个人内容。
- 返回 `project_detail_list`，包含 `topics`、`decisions`、`experiences`、`timelines` 等列表。
- 主题的 `content` 为摘要，`topic_description` 为现状，条目只返回与 `query` 相关的部分，决策附 `history` 与 `conflicts`。

::code-group

```python [Python (HTTP)]
import requests

API_KEY = "YOUR_API_KEY"
BASE_URL = "https://memos.memtensor.cn/api/openmem/v1"

data = {
    "user_id": "user_b",
    "query": "项目记忆库为什么选 PostgreSQL？现在做到哪了？",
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
    "query": "项目记忆库为什么选 PostgreSQL？现在做到哪了？",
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
          "topic_description": "项目记忆库采用 PostgreSQL，已接入向量检索。后续计划：补充容量压测。",
          "content": "选定 PostgreSQL 作为项目记忆库",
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
          "content": "项目记忆库使用 PostgreSQL。",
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
              "content": "先用 MySQL",
              "create_time": "2026-11-16T09:00:00+08:00",
              "user_ids": ["user_a"],
              "reason": "需要向量检索"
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

调用 `get/memory` 读取项目记忆，提供三种读取方式，请求中只能选择一种：

| 读取方式 | 请求字段 | 返回 |
| --- | --- | --- |
| 按空间读取主题 | `space_id` | `topic_detail_list`：主题列表，每个主题包含全部条目与来源会话 |
| 按主题读取条目 | `topic_id` + `type`（`decision`、`experience` 或 `timeline`） | `entry_detail_list`：该类型的分页条目 |
| 按 ID 读取单条 | `get/memory/{memory_id}`，`memory_id` 传主题 ID 或条目 ID | 单个主题或单条条目 |

按空间读取时，主题按 `update_time` 由近到远排序，支持分页，返回 `total`、`size`、`current`、`pages`。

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

响应示例（条目内容有省略）：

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
        "topic_summary": "为项目记忆选定 PostgreSQL 作为存储与检索数据库。",
        "topic_description": "项目记忆库采用 PostgreSQL，已接入向量检索。后续计划：补充容量压测。",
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
            "content": "项目记忆库使用 PostgreSQL。",
            "time": "2026-11-17T10:06:00+08:00",
            "update_time": "2026-11-17T10:06:00+08:00",
            "user_ids": ["user_a"],
            "sources": [
              {
                "conversation_id": "claude-code:dc00c5d9",
                "message_id": "m-1",
                "quote": "项目记忆库对比后选定 PostgreSQL",
                "content": "项目记忆库对比后选定 PostgreSQL，需要向量检索，MySQL 不满足。"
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

按主题读取条目时传入 `topic_id` 与 `type`：

```json
{
  "topic_id": "topic_3e8d10",
  "type": "decision",
  "page": 1,
  "size": 10
}
```

按 ID 读取单条记忆调用 `GET /get/memory/{memory_id}`。主题 ID 返回主题结构，条目 ID 返回对应类型的条目，并用 `topics` 数组标明所属主题：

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
    "content": "项目记忆库使用 PostgreSQL。",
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

| 操作 | 接口 | 请求 | 说明 |
| --- | --- | --- | --- |
| 删除指定主题 | `delete/memory` | `memory_ids`: `["topic_..."]` | 删除主题及其全部条目 |
| 清空空间的项目记忆 | `delete/memory` | `space_id` | 清空该空间的全部主题，保留空间、空间名称与项目指令 |
| 删除空间 | `delete/space` | `space_id` | 删除空间、项目指令与全部主题 |

删除空间后，之前提交的整理任务不会再写回，原始会话消息仍按原规则保留。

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
  检索项目记忆与其他记忆，返回相关主题与条目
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
