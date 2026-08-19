import { createApp } from 'vue'  // 1. Vue3核心
import { createPinia } from 'pinia'// 2. 状态管理
import ElementPlus from 'element-plus'// 3. UI组件库
import 'element-plus/dist/index.css' // 4. 组件库样式
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'// 5. 中文语言包

import App from './App.vue' // 6. 你的根组件
import router from './router'  // 7. 你的路由
import './mock'            // 8. 注册 Mock 接口（让 axios 封装有"后端"可用）
import './styles/global.scss' // 9. 你的全局样式

const app = createApp(App)// 9. 创建Vue应用

app.use(createPinia())   // 10. 装上Pinia
app.use(router)  // 11. 装上路由
app.use(ElementPlus, { locale: zhCn })   // 12. 装上Element Plus（中文）

app.mount('#app') // 13. 挂到index.html的#app上
