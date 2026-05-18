# Video Rolling Limiter

一款 Chrome 浏览器扩展，限制在 **Bilibili** 和 **YouTube** 上的可见浏览时间。

## 功能

- **前台可见时计时**：只在 Bilibili / YouTube 页面处于前台可见状态时累计使用时间。
- **滚动窗口限制**：过去 2 小时内累计满 1 小时后，自动拦截相关站点。
- **自动恢复**：2 小时滚动窗口里的使用时间自然滑出后，自动解除拦截。
- **手动重置**：点击扩展图标可查看已用时间，也可手动重置计时。

## 受限制的站点

| 站点 | 匹配模式 |
|------|----------|
| Bilibili | `bilibili.com`, `*.bilibili.com` |
| Bilibili 短链 | `b23.tv`, `*.b23.tv` |
| Bilibili TV | `bilibili.tv`, `*.bilibili.tv` |
| YouTube | `youtube.com`, `*.youtube.com` |
| YouTube 短链 | `youtu.be`, `*.youtu.be` |
| YouTube NoCookie | `youtube-nocookie.com`, `*.youtube-nocookie.com` |

## 安装

### 方式一：下载 Release 加载（推荐）

1. 下载最新版本：[📦 VideoLimiterExtension.zip](https://github.com/Zichao-xu/VideoLimiterExtension/releases/latest/download/VideoLimiterExtension.zip)
2. 解压到任意文件夹
3. 在 Chrome 或 Dia 浏览器打开 `chrome://extensions`
4. 开启 **Developer mode / 开发者模式**
5. 点击 **Load unpacked / 加载已解压的扩展程序**
6. 选择解压后的文件夹

### 方式二：克隆源码加载

```bash
git clone https://github.com/Zichao-xu/VideoLimiterExtension.git
cd VideoLimiterExtension
```

然后在 Chrome 中 `chrome://extensions` → 开启开发者模式 → Load unpacked → 选择本文件夹。

> ⚠️ Chrome 不允许直接从网页一键安装未上架扩展商店（Web Store）的 .crx 文件，以上两步是目前最简安装方式。

## 文件结构

```
.
├── manifest.json      # 扩展清单（Manifest V3）
├── background.js      # Service Worker：计时逻辑、拦截规则管理
├── content.js         # 内容脚本：每秒发送可见性心跳
├── popup.html         # 弹出面板 UI
├── popup.js           # 弹出面板逻辑
├── blocked.html       # 被拦截时的提示页面
└── README.md          # 本文档
```

## 技术细节

- **Manifest Version**: 3
- **核心权限**: `alarms`, `declarativeNetRequest`, `storage`, `tabs`
- **计时方式**: content.js 每秒检测 `document.visibilityState`，仅当页面可见时向 background.js 发送 tick
- **拦截机制**: 使用 `chrome.declarativeNetRequest.updateDynamicRules` 动态添加/移除重定向规则
- **数据存储**: 使用 `chrome.storage.local` 持久化计时事件数组

## 注意事项

- 这只管**装了扩展的浏览器**。
- Safari 不支持直接加载 Chrome 扩展。
- 计时基于页面可见性，切换标签页或最小化浏览器时不会累计。

## License

MIT
