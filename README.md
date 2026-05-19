# 工银e报 微信小程序

## How to Run

1. 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开微信开发者工具，选择"导入项目"
3. 选择项目根目录 `label-01315`
4. 填入 AppID（或使用测试号）
5. 点击"导入"即可运行项目

**运行模式选择：**
- **本地模式**：项目配置选择「不使用云服务」，使用内置 Mock 数据
- **云开发模式**：项目配置选择「微信云开发」，需开通云开发服务

## Services

- **云开发环境**：cloud1-6gy4ymx634c1d02f（需要时可更新为新环境ID）
- **云数据库集合**：
  - `news` - 存储资讯文章数据
  - `notifications` - 存储通知消息数据
  - `users` - 存储用户信息数据
- **云函数**：
  - `testCloud` - 测试云开发连接状态
  - `getNews` - 获取资讯列表（支持分页）
- **云存储**：用于存储文件资源

## 测试账号

无需测试账号，使用微信快捷登录即可体验全部功能。

**注意**：使用测试号可能无法开通云开发服务，建议使用正式 AppID 或直接使用本地模式体验。

## 题目内容

我要做一个带有云开发功能的微信小程序，云环境地址在cloud1-5gi634m449e07ca1，小程序的数据都记录在云存储中，小程序名字为工银e报，整体有如下页面，首页、通知、我的，以底部tabBar的方式展示。其他的功能都不要写，只需要实现最基本的项目内容

## 项目简介

工银e报是一款基于微信小程序的资讯应用，提供资讯浏览、通知管理和用户登录功能。项目支持云开发和本地模式两种运行方式。

## 快速开始

### 1. 环境准备
- 下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
- 准备微信小程序 AppID（可使用测试号）

### 2. 项目导入
1. 打开微信开发者工具，选择"导入项目"
2. 选择项目根目录 `label-01315`
3. 填入 AppID：``（或使用测试号）
4. 点击"导入"即可运行项目

### 3. 运行模式

#### 本地模式（推荐新手）
- 项目配置选择「不使用云服务」
- 使用内置的 Mock 数据，无需额外配置
- 所有功能正常运行，适合学习和演示

#### 云开发模式（完整功能）
1. 项目配置选择「微信云开发」
2. 开通云开发服务（工具栏点击云开发按钮）
3. 创建云环境，记录环境 ID
4. 更新 `config.js` 中的 `envId` 为新环境 ID
5. 上传部署云函数（可选）

## 功能特性

### 📱 三个核心页面
- **首页**：公告资讯列表，支持阅读量统计
- **通知**：消息通知中心，支持已读状态管理
- **我的**：个人中心，微信登录和数据统计

### 🔄 智能数据源切换
- **云端模式**：数据来自微信云数据库（绿色标识）
- **本地模式**：使用内置 Mock 数据（黄色标识）
- 自动降级：云服务不可用时自动切换到本地数据

### ✅ 完整的数据校验
- 云环境 ID 格式校验
- 数据库操作结果校验
- 用户输入参数校验
- 详细的错误日志记录

## 云函数（可选）

项目包含两个示例云函数：

### testCloud
- **功能**：测试云开发连接状态
- **返回**：用户 openid、环境信息、时间戳
- **部署**：右键 `cloudfunctions/testCloud` → 上传并部署

### getNews
- **功能**：获取资讯列表（支持分页和分类）
- **参数**：`page`, `pageSize`, `category`
- **部署**：右键 `cloudfunctions/getNews` → 上传并部署

## 云开发测试流程

### 1. 配置云环境
1. 打开微信开发者工具，点击顶部 **云开发** 按钮
2. 如未开通，先开通云开发并创建云环境
3. 记录云环境 ID（如 `cloud1-6gy4ymx634c1d02f`）
4. 更新 `config.js` 中的 `envId` 为你的环境 ID
5. 右键点击 `cloudfunctions` 文件夹 → **当前环境** → 选择你的云环境

### 2. 部署云函数
1. 右键点击 `cloudfunctions/testCloud` 文件夹
2. 选择 **上传并部署：云端安装依赖**（注意：必须选择"云端安装依赖"，否则会报缺少依赖错误）
3. 等待部署完成，控制台显示"上传云函数成功"

### 3. 测试云函数调用
在开发者工具的 **调试器** 控制台中输入以下代码：

```javascript
wx.cloud.callFunction({
  name: 'testCloud',
  data: { test: 'hello' }
}).then(res => {
  console.log('云函数调用成功:', res.result)
}).catch(err => {
  console.error('云函数调用失败:', err)
})
```

### 4. 验证成功
如果返回以下格式的结果，说明云开发功能正常：

```json
{
  "success": true,
  "message": "云函数调用成功！",
  "data": {
    "openid": "oXXXX...",
    "appid": "wxXXXX...",
    "env": "cloud1-6gy4ymx634c1d02f",
    "timestamp": "2026-02-07T12:45:36.000Z",
    "receivedParams": { "test": "hello" }
  }
}
```

### 5. 创建数据库集合（可选）
如需使用云数据库存储真实数据：
1. 打开云开发控制台 → **数据库**
2. 点击 **添加集合**，创建以下集合：
   - `news` - 资讯数据
   - `notifications` - 通知数据
   - `users` - 用户数据
3. 刷新小程序，首页将显示云端数据（绿色"云端"标识）

### 常见问题

| 错误信息 | 解决方案 |
|---------|---------|
| `Cannot find module 'wx-server-sdk'` | 重新部署，选择"上传并部署：云端安装依赖" |
| `database collection not exists` | 在云开发控制台创建对应的数据库集合 |
| `请在编辑器云函数根目录选择一个云环境` | 右键 cloudfunctions 文件夹，选择当前环境 |

## 数据库结构（云开发模式）

### news 集合（资讯）
```json
{
  "_id": "自动生成",
  "title": "资讯标题",
  "content": "资讯内容",
  "category": "公告|资讯",
  "views": 0,
  "createTime": "2024-01-01T00:00:00.000Z"
}
```

### notifications 集合（通知）
```json
{
  "_id": "自动生成",
  "title": "通知标题",
  "content": "通知内容",
  "type": "system|update|info|alert",
  "createTime": "2024-01-01T00:00:00.000Z"
}
```

### users 集合（用户）
```json
{
  "_id": "自动生成",
  "openid": "用户唯一标识",
  "nickName": "用户昵称",
  "avatarUrl": "头像URL",
  "createTime": "2024-01-01T00:00:00.000Z",
  "updateTime": "2024-01-01T00:00:00.000Z"
}
```

## 项目配置

### config.js 配置文件
```javascript
module.exports = {
  cloud: {
    envId: 'your-env-id',        // 云环境 ID
    traceUser: true              // 用户追踪
  },
  collections: {
    news: 'news',                // 资讯集合
    notifications: 'notifications', // 通知集合
    users: 'users'               // 用户集合
  },
  pagination: {
    newsLimit: 20,               // 资讯分页大小
    notificationLimit: 50        // 通知分页大小
  }
}
```

## 项目结构

```
label-01315/
├── README.md                    # 项目说明
├── project.config.json          # 项目配置
├── app.js                       # 应用入口（云开发初始化、Mock数据）
├── app.json                     # 全局配置（tabBar、页面路由）
├── app.wxss                     # 全局样式
├── config.js                    # 配置文件（环境ID、集合名称）
├── sitemap.json                 # 搜索优化配置
├── cloudfunctions/              # 云函数目录
│   ├── testCloud/               # 测试云函数
│   └── getNews/                 # 获取资讯云函数
├── images/                      # 图片资源
├── utils/                       # 工具类
│   └── logger.js                # 日志工具
└── pages/                       # 页面目录
    ├── index/                   # 首页（资讯列表）
    ├── notification/            # 通知页
    └── mine/                    # 我的页面
```

## 设计规范

### 🎨 主题配色
- **主色调**：#C41230（工商银行红）
- **背景色**：#F5F5F5（浅灰）
- **文字色**：#333333（深灰）
- **云端标识**：#38EF7D（绿色）
- **本地标识**：#FFC107（黄色）

### 📐 界面设计
- 采用卡片式布局，圆角 16rpx
- 渐变色按钮和标题栏
- 统一的图标和字体规范
- 响应式设计，适配不同屏幕

## 开发日志

### 日志标签说明
| 标签 | 说明 |
|------|------|
| `[App]` | 应用生命周期 |
| `[Cloud]` | 云开发相关 |
| `[DB]` | 数据库操作 |
| `[Mock]` | 本地数据 |
| `[User]` | 用户操作 |
| `[Notification]` | 通知功能 |
| `[首页]` | 首页功能 |
| `[通知]` | 通知页功能 |
| `[我的]` | 个人中心功能 |

## 技术栈

- **前端**：微信小程序原生开发
- **后端**：微信云开发（CloudBase）
- **数据库**：云数据库（MongoDB）
- **存储**：云存储
- **函数**：云函数（Node.js）

## 许可证

MIT License
