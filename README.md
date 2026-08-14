# 🏠 宿舍管理系统（Dormitory Management System）

一个基于 **Vue 3** 的前端学生宿舍管理系统。登录后可在首页查看数据统计与图表，对宿舍进行增删改查，并记录与跟踪报修进度。纯前端实现，数据保存在浏览器 `localStorage`，开箱即用。

> 🔗 在线预览：**[https://shuxiaohao168000-ai.github.io/dorm-system/](https://shuxiaohao168000-ai.github.io/dorm-system/)**（任意用户名密码均可登录）

---

## ✨ 功能特性

| 页面 | 功能 |
| --- | --- |
| **登录页** | 黑色夜空背景 + 动态床动画（GSAP），任意账号密码即可进入 |
| **首页看板** | 4 个统计卡片（楼栋数 / 房间数 / 已住床位 / 入住率） + ECharts 柱状图（各楼栋入住率）+ 饼图（卫生评分分布） |
| **宿舍管理** | 宿舍列表的**增删改查**，支持按房间号搜索、按楼栋筛选，卫生评分彩色标签，一键重置数据 |
| **报修记录** | 新增报修，状态流转：`待处理 → 处理中 → 已完成`，支持按状态筛选 |

## 🛠 技术栈

- **Vue 3**（`<script setup>` 组合式 API）
- **Vite 5** 构建
- **Pinia** 状态管理（统一数据仓库 + localStorage 持久化）
- **Vue Router 4**（hash 模式 + 登录路由守卫）
- **Element Plus** UI 组件库（中文语言包）
- **ECharts** 数据可视化
- **GSAP** 页面动效
- **SCSS** 样式

## 📁 项目结构

```
dorm-system/
├── src/
│   ├── layouts/
│   │   └── Layout.vue        # 整体布局：侧边菜单 + 顶部栏 + 路由出口
│   ├── views/                # 页面
│   │   ├── Login.vue         # 登录页（黑背景 + 动态床）
│   │   ├── Dashboard.vue     # 首页看板（统计卡片 + 图表）
│   │   ├── DormManage.vue    # 宿舍管理（增删改查）
│   │   └── RepairList.vue    # 报修记录（状态流转）
│   ├── stores/
│   │   └── dorm.js           # Pinia 数据仓库（宿舍 + 报修数据、computed、增删改查方法）
│   ├── router/
│   │   └── index.js          # 路由配置 + 登录守卫 + 标题更新
│   ├── styles/
│   │   └── global.scss       # 全局样式
│   ├── App.vue               # 根组件
│   └── main.js               # 应用入口（注册 Pinia / Router / Element Plus）
├── index.html
├── vite.config.js
├── package.json
└── .gitignore
```

## 🚀 本地运行

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器
npm run dev
```

浏览器访问 `http://localhost:3000` 即可（任意用户名密码均可登录）。

```bash
# 构建生产包
npm run build
# 预览构建产物
npm run preview
```

## 💡 说明

- 纯前端项目，**无后端依赖**，数据存于浏览器 `localStorage`（刷新不丢失）。
- 构建产物已适配 `GitHub Pages` 子路径部署（`vite.config.js` 中 `base: './'`，路由使用 hash 模式）。
