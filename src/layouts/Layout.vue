<template>
  <!-- Layout.vue 是整体布局组件（登录后所有页面的"外壳"）
       左边：菜单（首页看板/宿舍管理/报修记录）
       顶部：折叠按钮 + 页面标题 + 退出登录
       中间：router-view 显示当前子页面内容 -->
  <el-container class="layout-container">
    <!-- 左侧菜单栏 -->
    <el-aside :width="isCollapse ? '64px' : '220px'" class="layout-aside">
      <!-- 顶部Logo -->
      <div class="logo">
        <span v-if="!isCollapse">🏠 宿舍管理</span>  <!-- 展开时显示文字 -->
        <span v-else>🏠</span>                         <!-- 折叠时只显示图标 -->
      </div>
      <!-- 菜单组件：router 属性=点击菜单项自动跳路由 -->
      <el-menu
        :default-active="route.path"
        :collapse="isCollapse"
        router
        background-color="#001529"
        text-color="#ffffffa6"
        active-text-color="#ffffff"
      >
        <!-- 菜单按角色动态渲染：只显示当前角色有权限的菜单项 -->
        <el-menu-item v-for="menu in visibleMenus" :key="menu.path" :index="menu.path">
          <el-icon><component :is="menu.icon" /></el-icon>
          <template #title>{{ menu.title }}</template>
        </el-menu-item>

      </el-menu>
    </el-aside>

    <!-- 右侧主区域 -->
    <el-container>
      <!-- 顶部栏：折叠按钮 + 页面标题 + 退出 -->
      <el-header class="layout-header">
        <div class="header-left">
          <!-- 折叠/展开菜单的按钮：点击切换 isCollapse -->
          <el-icon class="collapse-btn" @click="isCollapse = !isCollapse">
            <Fold v-if="!isCollapse" />     <!-- 展开时显示"收起"图标 -->
            <Expand v-else />               <!-- 折叠时显示"展开"图标 -->
          </el-icon>
          <!-- 页面标题：从路由的 meta.title 读（登录页/首页看板...） -->
          <span class="page-title">{{ route.meta.title }}</span>
        </div>
        <div class="header-right">
          <!-- 退出登录按钮 -->
          <el-button type="danger" size="small" @click="handleLogout">退出登录</el-button>
        </div>
      </el-header>

      <!-- [重点] 中间内容区：<router-view> 是"插槽"，
           当前路由对应的子页面（Dashboard/DormManage/RepairList）
           会自动显示在这里 -->
      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
// ===== 脚本部分：Layout的交互逻辑 =====
import { ref, computed } from 'vue'                      // 响应式
import { useRoute, useRouter } from 'vue-router' // 路由读取/跳转
import { DataBoard, House, Tools, Fold, Expand } from '@element-plus/icons-vue' // 图标
import { useUserStore } from '../stores/user'   // 用户仓库（菜单过滤和退出登录用）

const route = useRoute()    // 读取当前路由信息（URL、meta标题等）
const router = useRouter()  // 路由跳转工具（router.push跳转）
const isCollapse = ref(false)  // 菜单是否折叠（默认false展开）开关
const userStore = useUserStore()  // 拿到用户仓库（菜单过滤、退出登录都要用）
// ===== 菜单配置：每一项 = 一个菜单（路径 + 标题 + 图标 + 谁能看）=====
// roles 要和路由里的 meta.roles 保持一致（面试讲：菜单权限与路由权限"数据同源"）
const menuList = [
  { path: '/dashboard', title: '首页看板', icon: DataBoard, roles: ['admin', 'dorm'] },
  { path: '/dorm',      title: '宿舍管理', icon: House,     roles: ['admin', 'dorm', 'student'] },
  { path: '/repair',    title: '报修记录', icon: Tools,     roles: ['admin', 'dorm'] },
]

// 当前角色能看到的菜单：从 menuList 里过滤出"包含当前角色"的那几项
const visibleMenus = computed(() => {
  return menuList.filter(m => m.roles.includes(userStore.role))
})
// 退出登录：清空用户仓库（token/role/username 内存+localStorage 一起清），再跳登录页
function handleLogout() {
  userStore.logout()   // 关键：清掉 token，守卫才会判定"未登录"
  router.push('/login')
}
</script>

<style lang="scss" scoped>
/* ===== 布局样式 ===== */
.layout-container {
  height: 100vh;   /* 占满全屏高度 */
}
/* 左侧菜单 */
.layout-aside {
  background: #001529;      /* 深蓝背景（经典管理后台风格）*/
  transition: width 0.3s;   /* 折叠/展开有过渡动画 */
  overflow: hidden;          /* 内容超出隐藏 */
}
/* Logo区域 */
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  white-space: nowrap;   /* 不换行 */
}
/* 顶部栏 */
.layout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;  /* 左右分开 */
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);  /* 底部阴影 */
  padding: 0 20px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;   /* 元素间距 */
}
/* 折叠按钮 */
.collapse-btn {
  font-size: 20px;
  cursor: pointer;   /* 鼠标变手型 */
}
/* 页面标题 */
.page-title {
  font-size: 16px;
  font-weight: 600;
}
/* 中间内容区 */
.layout-main {
  background: #f0f2f5;  /* 浅灰背景 */
  padding: 20px;
}
</style>
