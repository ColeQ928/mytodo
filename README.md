# MyTodo - 个人待办事项管理工具

**版本:** 0.1.0

## 功能特性

- ✅ 任务 CRUD（创建、查看、编辑、删除）
- ✅ 清单分类（多清单管理）
- ✅ 优先级（低、中、高、紧急）
- ✅ 子任务管理
- ✅ 到期日期和提醒通知
- ✅ 搜索与过滤
- ✅ 日历视图（月视图显示任务）
- ✅ 看板视图（可自定义列，支持拖拽）
- 🔄 企业微信日历双向同步（开发中）

## 技术栈

- **前端**: 原生 HTML/JS/CSS
- **后端**: Node.js + Express
- **数据库**: SQLite (sql.js)

## 快速开始

### 安装依赖
```bash
npm install
```

### 启动服务
```bash
npm start
```

然后访问 http://localhost:8999

## 服务管理

### 启动服务
```bash
start-service.bat
```

### 停止服务
```bash
stop-service.bat
```

### 安装开机自启
```bash
install-autostart.bat
```
（需要以管理员身份运行）

### 卸载开机自启
```bash
uninstall-autostart.bat
```
（需要以管理员身份运行）

## 配置

复制 `.env.example` 为 `.env`，按需修改：

```
PORT=8999
WECOM_CORPID=your_corp_id
WECOM_CORP_SECRET=your_corp_secret
```

## 数据存储

所有数据存储在 `data/mytodo.db` 文件中（SQLite 数据库）。

## 目录结构

```
Mytodo/
├── server/           # 后端服务
│   ├── index.js      # 服务器入口
│   ├── config/       # 数据库配置
│   ├── db/           # 数据库 schema
│   ├── routes/       # API 路由
│   └── services/     # 业务逻辑
├── public/           # 前端静态文件
│   ├── index.html
│   ├── css/
│   └── js/
└── data/             # 数据库文件
    └── mytodo.db
```
