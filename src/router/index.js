import { createRouter, createWebHashHistory } from 'vue-router'
import Layout from '../layouts/Layout.vue'
import { useUserStore } from '../stores/user'   // 引入用户仓库（第4步新增）

/* ===== 路由配置 ===== */
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    // 404 页面：作为"顶级路由"（不在 Layout 框架里），无权限/路径不存在都跳这里
    path: '/404',
    name: 'NotFound',
    component: () => import('../views/NotFound.vue'),
    meta: { title: '404' }
  },
  {
    path: '/',
    component: Layout,
    // 根路径根据角色重定向：学生进 /dorm，其余进 /dashboard
    // （避免学生一进首页就被硬编码的 /dashboard 权限卡到 /404）
    redirect: (to) => (useUserStore().role === 'student' ? '/dorm' : '/dashboard'),
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '首页看板', roles: ['admin', 'dorm'] }   // roles = 谁可以访问
      },
      {
        path: 'dorm',
        name: 'DormManage',
        component: () => import('../views/DormManage.vue'),
        meta: { title: '宿舍管理', roles: ['admin', 'dorm', 'student'] }
      },
      {
        path: 'repair',
        name: 'RepairList',
        component: () => import('../views/RepairList.vue'),
        meta: { title: '报修记录', roles: ['admin', 'dorm'] }
      }
    ]
  },
  {
    // 兜底路由：所有没匹配上的路径（比如 /abc），都重定向到 404
    path: '/:pathMatch(.*)*',
    redirect: '/404'
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

// 根据角色返回默认首页（登录后/已登录访问登录页时的兜底跳转）
function defaultPath(role) {
  return role === 'student' ? '/dorm' : '/dashboard'
}

/* ===== 全局前置守卫：登录校验 + 角色权限校验（面试必考）===== */
router.beforeEach((to, from, next) => {
  // 【重点坑】useUserStore() 必须写在守卫函数"里面"，不能写在文件最顶部
  // 原因：Pinia 在 main.js 里才挂载，写在顶部会在挂载前调用 → 报"没有 active Pinia"错
  const userStore = useUserStore()
  const role = userStore.role

  if (!userStore.isLoggedIn) {
    // ---- 未登录 ----
    if (to.path === '/login') {
      next()                 // 去的就是登录页 → 放行（关键：避免死循环）
    } else {
      next('/login')         // 去别的页 → 踢回登录页
    }
  } else {
    // ---- 已登录 ----
    // 登录态异常兜底：token 在但 role 缺失/非法（常见是旧版本残留的 localStorage），
    // 强制回到登录页重新登录，避免被权限守卫统一判成 /404 卡死
    if (!['admin', 'dorm', 'student'].includes(role)) {
      next('/login')
      return
    }
    if (to.path === '/login') {
      next(defaultPath(role))  // 已登录还去登录页 → 直接回自己的首页
      return
    }
    // 权限校验：路由配了 roles 才检查；没配（/login、/404）直接放行
    const roles = to.meta.roles
    if (roles && !roles.includes(role)) {
      next('/404')           // 角色不在允许名单里 → 跳 404
      return
    }
    next()
  }
})

// 后置守卫：跳转完成后改浏览器标签标题
router.afterEach((to) => {
  document.title = (to.meta.title || '') + ' - 宿舍管理系统'
})

export default router
