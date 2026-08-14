import { createRouter, createWebHashHistory } from 'vue-router'
import Layout from '../layouts/Layout.vue'

/* ===== 路由配置：URL 地址 ? 页面的对应关系 =====
 * 面试说：我用 vue-router 做路由，4个页面
 * /login 登录页，/dashboard 首页看板，/dorm 宿舍管理，/repair 报修记录
 */

const routes = [
  {
    path: '/login',                    // 访问地址（URL）
    name: 'Login',                     // 路由名字（代码里跳转用）
    component: () => import('../views/Login.vue'),  // 对应页面（懒加载：用到才加载）
    meta: { title: '登录' }             // 元信息（页面标题等）
  },
  {
    path: '/',                         // 根路径 = 登录后的主框架
    component: Layout,                 // 用 Layout.vue 布局（左侧菜单+顶部栏）component = 访问这个路径时，渲染哪个页面/组件。
    redirect: '/dashboard',            // 默认重定向到首页看板  redirect 管"跳转
    children: [                        // 子路由：都嵌在 Layout 里
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '首页看板' }
      },
      {
        path: 'dorm',
        name: 'DormManage',
        component: () => import('../views/DormManage.vue'),
        meta: { title: '宿舍管理' }
      },
      {
        path: 'repair',
        name: 'RepairList',
        component: () => import('../views/RepairList.vue'),
        meta: { title: '报修记录' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),   // hash模式：URL带#号，刷新不404
  routes
})

// ===== 路由守卫：未登录跳转登录页（面试必问）=====
// 每次跳转页面时都会执行这个函数
router.beforeEach((to, from, next) => {           // 路由守卫  //  to   = 想去哪儿（{ path: '/dorm' }）//  from = 从哪儿来（{ path: '/dashboard' }）//  next = "放行"函数，必须调用一次
  const isLoggedIn = localStorage.getItem('isLoggedIn')  // 读登录状态
  if (to.path !== '/login' && !isLoggedIn) {  // 想去非登录页 且 没登录
    next('/login')   // 踢回登录页
  } else {
    next()           // 否则放行
  }
})

// ===== 后置守卫：跳转完成后改浏览器标签标题（面试加分）=====
// 每次跳转完成后，把浏览器标签页标题改成"当前页面名 - 宿舍管理系统"
router.afterEach((to, from) => {
  // to.meta.title 是路由里配置的页面名（登录/首页看板/宿舍管理/报修记录）
  document.title = (to.meta.title || '') + ' - 宿舍管理系统'  //   || '' 是"防未来出错"的保险，不会显示 undefined
})

export default router
