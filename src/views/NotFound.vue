<template>
  <!-- 404 页面：页面不存在 / 无权限访问时显示 -->
  <div class="not-found">
    <div class="code">404</div>
    <div class="desc">页面不存在，或你没有权限访问</div>
    <el-button type="primary" @click="goHome">返回首页</el-button>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

// 返回首页：跳回首页看板（后续第 4 步会根据角色决定真正能去的页面）
function goHome() {
  router.push('/dashboard')
}
</script>

<style lang="scss" scoped>
/* 整个页面垂直水平居中 */
.not-found {
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f0f2f5;   /* 和后台浅灰背景一致 */
}
/* 大数字 404 */
.code {
  font-size: 120px;
  font-weight: bold;
  color: #409eff;
  line-height: 1;
}
/* 提示文字 */
.desc {
  margin: 16px 0 24px;
  color: #999;
  font-size: 16px;
}
</style>
