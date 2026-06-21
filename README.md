# QR & Short Link — Cloudflare Worker

一个在 Cloudflare Workers 上运行的轻量级二维码生成 + 短链服务，无需框架，一键部署。

**在线演示**: https://qr-converter.wenzehou.workers.dev

---

## 功能

### 二维码生成
- POST `/api/qr` — 生成二维码 SVG（支持自定义颜色、尺寸）
- GET `/api/qr?url=xxx` — 快捷 GET 生成
- 支持格式：SVG（可下载为 PNG）
- 自定义前景色、背景色、尺寸

### 短链服务
- POST `/api/shorten` — 创建短链（支持自定义别名）
- GET `/s/:code` — 301 跳转（自动计数）
- GET `/api/stats/:code` — 查看统计（点击次数）
- 6 位 base62 随机码，冲突自动重试

### 前端页面
- 暗色科技风 UI，双 Tab 切换
- 输入 URL 同时生成二维码 + 短链
- 一键下载 PNG、复制 SVG、复制短链
- 移动端友好

---

## 一键部署

### 方式一：Cloudflare Dashboard

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dadu0699/qr-code)

### 方式二：命令行

```bash
# 1. 克隆
git clone https://github.com/dadu0699/qr-code.git
cd qr-code

# 2. 安装依赖
npm install

# 3. 创建 KV 命名空间（首次部署需要）
npx wrangler kv:namespace create QR_LINKS

# 4. 将上面输出的 ID 写入 wrangler.jsonc
# 编辑 wrangler.jsonc，填入 kv_namespaces[0].id

# 5. 部署
npx wrangler deploy
```

部署后你会得到类似 `https://qr-converter.你的子域名.workers.dev` 的地址。

---

## 配置

### 自定义品牌

通过环境变量自定义页面品牌文字（在 wrangler.jsonc 或 Cloudflare Dashboard 中设置）：

| 环境变量 | 默认值 | 说明 |
|---------|--------|------|
| `SITE_TITLE` | `QR & Short Link · Cloudflare Worker` | 浏览器标签标题 |
| `BRAND_NAME` | `QR Tool` | 导航栏和页脚品牌名 |
| `BRAND_SUBTITLE` | `Cloudflare Workers` | 页脚副标题 |

### 自定义短链域名

将你的自定义域名指向 Worker 后，短链会自动使用当前请求域名。

1. 在 Cloudflare Dashboard → Workers & Pages → `qr-converter` → **Routes** 添加路由
2. 或通过 **Custom Domains** 绑定

---

## API 文档

### 生成二维码

```bash
POST /api/qr
Content-Type: application/json

{"url": "https://example.com", "format": "svg", "dark": "#000000", "light": "#FFFFFF", "size": 300}
```

```bash
# 快捷方式
GET /api/qr?url=https://example.com&format=svg
```

### 创建短链

```bash
POST /api/shorten
Content-Type: application/json

{"url": "https://very-long-url.com/page?param=value", "custom": "my-link"}
```

响应：

```json
{"short": "https://your.domain/s/Ab3xYz", "code": "Ab3xYz"}
```

### 跳转

```bash
GET /s/Ab3xYz
# → 301 → 原始 URL
```

### 统计

```bash
GET /api/stats/Ab3xYz
# → {"code":"Ab3xYz","url":"...","clicks":42,"created_at":"2026-06-21T12:00:00Z"}
```

---

## 技术栈

| 组件 | 选型 |
|------|------|
| 运行时 | Cloudflare Workers |
| 路由 | itty-router |
| 二维码 | qrcode (npm) |
| 数据存储 | Workers KV |
| 语言 | TypeScript |
| UI | 原生 HTML + CSS + JS |
| 部署 | wrangler CLI |

---

## 项目结构

```
├── src/
│   ├── index.ts         # Worker 入口，路由分发
│   ├── qr.ts            # 二维码生成逻辑
│   ├── shortlink.ts     # 短链 CRUD
│   ├── html.ts          # 前端模板 (可配置品牌)
│   └── utils.ts         # 工具函数
├── test/
│   └── api.test.js      # 端到端测试 (11 个用例)
├── public/
│   └── favicon.svg      # 网站图标
├── wrangler.jsonc        # Cloudflare 配置
├── package.json
└── tsconfig.json
```

---

## 开发

```bash
npm run dev     # 本地开发 (http://localhost:8787)
npm run deploy  # 部署到 Cloudflare
npm test        # 运行测试
```

---

## License

MIT
