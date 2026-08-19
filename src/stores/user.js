// src/stores/user.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/* ===== 用户仓库（Pinia）—— 专门管"当前登录用户"的信息 =====
 * 和 dorm.js 管宿舍数据一样，user.js 管：token（登录凭证）、role（角色）、username（用户名）
 * 面试讲：我用 Pinia 存全局用户信息，用 localStorage 做持久化，刷新页面登录状态不丢
 */

export const useUserStore = defineStore('user', () => {
  // ===== State（数据）=====
  // 注意：初始值直接从 localStorage 读，这样"刷新页面"时能立刻恢复登录状态
  // localStorage.getItem(xxx) || ''  意思是：本地有就取出来，没有就用空字符串
  const token = ref(localStorage.getItem('token') || '')          // 登录凭证（真实项目由后端返回）
  const role = ref(localStorage.getItem('role') || '')            // 角色：admin / dorm / student
  const username = ref(localStorage.getItem('username') || '')    // 用户名

  // ===== 计算属性 =====
  // 是否已登录：有 token 就算登录（token 是登录的唯一凭证）
  const isLoggedIn = computed(() => !!token.value)

  // ===== Actions（方法）=====
  // 登录：把登录接口返回的用户信息存进来，并同步写进 localStorage（刷新不丢）
  function login(userInfo) {                   //userInfo = {token: 'xxx', role: 'admin', username: 'admin'}
    token.value = userInfo.token
    role.value = userInfo.role
    username.value = userInfo.username
    localStorage.setItem('token', token.value)
    localStorage.setItem('role', role.value)
    localStorage.setItem('username', username.value)
  }

  // 退出登录：清空内存里的值 + 删掉 localStorage
  function logout() {
    token.value = ''
    role.value = ''
    username.value = ''
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('username')
  }

  // 导出，页面才能用
  return { token, role, username, isLoggedIn, login, logout }
})
