import axios from 'axios'
import { ElMessage, ElLoading } from 'element-plus'

/* ===== Axios 二次封装（前端工程化核心）=====
 * 面试讲：对 axios 做了一层封装，统一处理了 4 件事：
 *   1) 请求拦截器：自动携带 token（Authorization 头）
 *   2) 响应拦截器：统一拆包（后端 {code,data,message} 结构）+ 错误码归类提示
 *   3) 全局 loading：用计数器避免并发请求时 loading 叠加闪烁
 *   4) 401 自动登出：token 失效跳回登录页
 */

// 创建实例（baseURL 走环境变量，真实项目填网关地址；这里为空，配合 Mock 使用）
const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '',
  timeout: 10000,
})

// ===== 全局 loading 管理（计数器方案）=====
let loadingCount = 0
let loadingInstance = null
let loadingTimer = null

function showLoading() {
  loadingCount++
  if (loadingCount === 1) {
    // 延迟 200ms 再显示，避免快速请求时 loading 一闪而过
    loadingTimer = setTimeout(() => {
      loadingInstance = ElLoading.service({ fullscreen: true, text: '加载中...', background: 'rgba(0,0,0,0.3)' })
    }, 200)
  }
}
function hideLoading() {
  loadingCount = Math.max(0, loadingCount - 1)
  if (loadingCount === 0) {
    clearTimeout(loadingTimer)
    if (loadingInstance) {
      loadingInstance.close()
      loadingInstance = null
    }
  }
}

// ===== 请求拦截器 =====
service.interceptors.request.use(
  (config) => {
    showLoading()
    // token 从 localStorage 读（Pinia 挂载前也能取，避免 active Pinia 报错）
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => {
    hideLoading()
    return Promise.reject(error)
  }
)

// ===== 响应拦截器 =====
service.interceptors.response.use(
  (response) => {
    hideLoading()
    const res = response.data
    // 约定后端返回 { code, data, message }，这里直接拆出 data
    if (res && typeof res === 'object' && 'code' in res) {
      if (res.code !== 200 && res.code !== 0) {
        ElMessage.error(res.message || '请求失败')
        return Promise.reject(new Error(res.message || 'Error'))
      }
      return res.data
    }
    return res
  },
  (error) => {
    hideLoading()
    const status = error.response?.status
    if (status === 401) {
      ElMessage.error('登录已过期，请重新登录')
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      localStorage.removeItem('username')
      if (location.hash !== '#/login') location.hash = '#/login'
    } else if (status === 403) {
      ElMessage.error('没有权限访问该资源')
    } else if (status === 404) {
      ElMessage.error('请求的资源不存在')
    } else if (status >= 500) {
      ElMessage.error('服务器异常，请稍后重试')
    } else {
      // 优先用后端返回的业务错误信息（如 { error: '验证码错误' }），没有再退化为 axios 自带信息
      const data = error.response?.data
      const msg = (data && (data.error || data.message)) || error.message || '网络异常'
      ElMessage.error(msg)
    }
    return Promise.reject(error)
  }
)

export default service
