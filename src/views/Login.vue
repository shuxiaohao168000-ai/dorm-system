<template>
  <!-- 登录页：黑色夜空背景 + 动态床 + 深色玻璃登录卡片
       床和星星是纯CSS装饰，用 GSAP 做动态动画（整张床轻晃、被子呼吸、Zzz 飘起、星星闪烁） -->
  <div class="login-page" ref="rootRef">
    <!-- 夜空星星：v-for 生成一批小圆点 -->
    <div class="stars">
      <span
        v-for="n in 30"
        :key="n"
        class="star"
        :style="{ left: starPos(n, 'x'), top: starPos(n, 'y'), width: starSize(n), height: starSize(n) }"
      ></span>
    </div>
    <!-- 月亮 -->
    <div class="moon"></div>

    <!-- 动态床场景：床 + 枕头 + 被子 + 睡觉的人 + 飘起的Zzz -->
    <div class="bed-scene">
      <div class="bed">
        <div class="headboard"></div>
        <div class="bed-frame"></div>
        <div class="mattress"></div>
        <div class="pillow"></div>
        <div class="blanket">
          <div class="blanket-sleeper"></div>
        </div>
        <span class="zzz zzz-1">Z</span>
        <span class="zzz zzz-2">Z</span>
        <span class="zzz zzz-3">z</span>
      </div>
    </div>

    <!-- 登录卡片 -->
    <el-card class="login-card">
      <div class="login-icon">🏠</div>
      <h2 class="login-title">宿舍管理系统</h2>
      <p class="login-subtitle">学生宿舍管理平台 · 让管理更简单</p>
      <!-- 表单：username密码两个输入框
           v-model = 双向绑定（输入啥，form.xxx就是啥）
           rules = 校验规则（必填）-->
      <el-form :model="form" :rules="rules" ref="formRef" @keyup.enter="handleLogin">
        <el-form-item prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" prefix-icon="Lock" show-password />
        </el-form-item>
        <el-form-item>
          <!-- @click 点击登录；:loading 登录中转圈 -->
          <el-button type="primary" style="width: 100%" @click="handleLogin" :loading="loading">
            登 录
          </el-button>
        </el-form-item>
      </el-form>
      <p class="login-tip">任意用户名密码均可登录（前端模拟）</p>
    </el-card>
  </div>
</template>

<script setup>
// ===== 组合式API（script setup）是Vue3推荐写法 =====
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue' // ref=单个值响应式，reactive=对象响应式
import { useRouter } from 'vue-router'        // 路由跳转
import { ElMessage } from 'element-plus'      // 消息提示
import gsap from 'gsap'                        // 动效库

const router = useRouter()
const formRef = ref(null)      // 表单组件引用（校验用）
const loading = ref(false)     // 登录中状态（按钮转圈）
const rootRef = ref(null)      // 页面根节点引用（GSAP 作用域）

// 表单数据（reactive包裹，v-model双向绑定到这里）
const form = reactive({ username: '', password: '' })

// 校验规则：两个框都必填
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],  //trigger: 'blur' 这个意思是"输入框失去焦点时检查"
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

// ===== 星星位置/大小（用固定公式生成，保证每次打开都一样）=====
function starPos(i, axis) {
  // 用 (i * 37) 取模制造伪随机分布，但不重复刷新位置
  const seed = i * 37 + (axis === 'x' ? 13 : 71)
  const p = (seed % 1000) / 10   // 0~100 的百分比
  return `${p}%`
}
function starSize(i) {
  const s = 1 + (i % 3)          // 1~3px
  return `${s}px`
}

// 点击登录
function handleLogin() {
  formRef.value.validate((valid) => {
    if (!valid) return
    loading.value = true
    setTimeout(() => {
      localStorage.setItem('isLoggedIn', 'true')     // [重点] 存登录状态到本地浏览器
      localStorage.setItem('username', form.username) // 存用户名
      ElMessage.success('登录成功')
      router.push('/dashboard')                       // [重点] 跳转到首页看板
      loading.value = false
    }, 500)
  })
}

// ===== GSAP 动效（纯视觉，不动任何按钮/登录逻辑）=====
// 用 gsap.context 把动画限定在登录页根节点内，离开页面时统一回收
// 注意：scope 要传真实DOM元素（rootRef.value），不能传ref对象，否则选择器匹配不到、动画静默失效
let animCtx = null
onMounted(() => {
  animCtx = gsap.context(() => {
    // ---- 整张床：缓慢上下轻晃（模拟"床在摇"的感觉）----
    gsap.to('.bed', { y: -8, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut' })

    // ---- 被子鼓起处：轻微呼吸起伏 ----
    gsap.to('.blanket-sleeper', { scaleY: 1.06, transformOrigin: '50% 100%', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })

    // ---- Zzz：三个字母轮流从枕头边飘起、变大、淡出，循环 ----
    gsap.utils.toArray('.zzz').forEach((el, i) => {
      const tl = gsap.timeline({ repeat: -1, delay: i * 0.55 })
      tl.fromTo(el, { y: 0, opacity: 0, scale: 0.6 }, { opacity: 0.95, scale: 1, duration: 0.5, ease: 'power1.out' })
        .to(el, { y: -48, opacity: 0, scale: 1.15, duration: 1.4, ease: 'power1.in' })
        .to({}, { duration: 1.0 })   // 飘完后停一会儿再循环
    })

    // ---- 星星：来回闪烁 ----
    gsap.utils.toArray('.star').forEach((el, i) => {
      gsap.to(el, { opacity: 0.15, duration: 1.3 + (i % 4) * 0.2, repeat: -1, yoyo: true, delay: (i % 6) * 0.3, ease: 'sine.inOut' })
    })

    // ---- 月亮：光晕缓慢呼吸 ----
    gsap.to('.moon', { scale: 1.06, duration: 3.6, repeat: -1, yoyo: true, ease: 'sine.inOut' })

    // ---- 卡片入场时间轴：层层错开浮现 ----
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
    tl.from('.login-card', { opacity: 0, y: 40, scale: 0.96, duration: 0.55 })
      .from('.login-icon', { opacity: 0, scale: 0.4, duration: 0.4 }, '-=0.15')
      .from('.login-title', { opacity: 0, y: 14, duration: 0.4 }, '-=0.25')
      .from('.login-subtitle', { opacity: 0, y: 10, duration: 0.4 }, '-=0.3')
      .from('.el-form-item', { opacity: 0, y: 10, duration: 0.4, stagger: 0.08 }, '-=0.3')
      .from('.login-tip', { opacity: 0, duration: 0.35 }, '-=0.25')
  }, rootRef.value)
})
onBeforeUnmount(() => {
  if (animCtx) animCtx.revert()   // 离开页面时撤销动画，防止内存泄漏
})
</script>

<style lang="scss" scoped>
/* ===== 登录页：黑色夜空 ===== */
.login-page {
  height: 100vh;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(900px 500px at 15% 10%, #1c3a63 0%, transparent 60%),
    radial-gradient(700px 500px at 90% 90%, #16223d 0%, transparent 60%),
    linear-gradient(180deg, #070b16 0%, #0a1122 55%, #0d1830 100%);
}

/* ---- 星星：绝对定位的小圆点 ---- */
.stars {
  position: absolute;
  inset: 0;
  z-index: 0;
}
.star {
  position: absolute;
  border-radius: 50%;
  background: #fff;
  opacity: 0.7;
}

/* ---- 月亮：右上角带光晕 ---- */
.moon {
  position: absolute;
  top: 7%;
  right: 8%;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #f5f7ff, #c6d4ff);
  box-shadow: 0 0 40px 10px rgba(190, 210, 255, 0.35);
  z-index: 0;
}

/* ---- 床场景：放在左侧，登录卡片放右侧 ---- */
.bed-scene {
  position: relative;
  width: 440px;
  height: 320px;
  margin-right: 80px;
  z-index: 1;
}
.bed {
  position: absolute;
  left: 30px;
  top: 60px;
  width: 360px;
  height: 190px;
}
/* 床头板：左侧竖起来的木板 */
.headboard {
  position: absolute;
  left: -8px;
  top: -38px;
  width: 36px;
  height: 176px;
  border-radius: 16px 16px 6px 6px;
  background: linear-gradient(180deg, #7c5a3a, #52381f);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
}
/* 床架：底下的木板底座 */
.bed-frame {
  position: absolute;
  left: 0;
  top: 0;
  width: 360px;
  height: 190px;
  border-radius: 18px;
  background: linear-gradient(180deg, #8a6844, #5a3f28);
  box-shadow: 0 22px 45px rgba(0, 0, 0, 0.6);
}
/* 床垫：浅色柔软的样子 */
.mattress {
  position: absolute;
  left: 12px;
  top: 12px;
  width: 336px;
  height: 108px;
  border-radius: 14px;
  background: linear-gradient(180deg, #f4f1ea, #ddd8cf);
}
/* 枕头：床头那边的白枕头 */
.pillow {
  position: absolute;
  left: 22px;
  top: -8px;
  width: 104px;
  height: 44px;
  border-radius: 20px;
  background: linear-gradient(180deg, #ffffff, #e6e4ee);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.2);
  z-index: 2;
}
/* 被子：盖住床的大部分，蓝色调 */
.blanket {
  position: absolute;
  left: 46px;
  top: 26px;
  width: 282px;
  height: 96px;
  border-radius: 16px;
  background: linear-gradient(180deg, #5f82dd, #3f5cb8);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.3);
  z-index: 1;
}
/* 被子里鼓起的人形（呼吸起伏就靠它） */
.blanket-sleeper {
  position: absolute;
  left: 150px;
  top: -18px;
  width: 136px;
  height: 62px;
  border-radius: 50%;
  background: linear-gradient(180deg, #7394ec, #4a6cc8);
}

/* ---- 飘起的 Zzz ---- */
.zzz {
  position: absolute;
  color: #ffffff;
  font-weight: bold;
  opacity: 0;
  z-index: 3;
  text-shadow: 0 0 10px rgba(160, 200, 255, 0.6);
}
.zzz-1 { left: 78px;  top: -46px; font-size: 24px; }
.zzz-2 { left: 116px; top: -70px; font-size: 17px; }
.zzz-3 { left: 148px; top: -92px; font-size: 13px; }

/* ---- 登录卡片：深色玻璃 ---- */
.login-card {
  width: 400px;
  padding: 20px;
  position: relative;
  z-index: 1;
  background: rgba(15, 23, 42, 0.6);      /* 深色半透明 */
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  backdrop-filter: blur(14px);             /* 背景模糊，玻璃质感 */
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}
.login-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  border-radius: 18px;
  background: linear-gradient(135deg, #1e3a5f 0%, #2c4a7a 100%);
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.3);
}
.login-title {
  text-align: center;
  margin-bottom: 6px;
  color: #ffffff;
}
.login-subtitle {
  text-align: center;
  margin-bottom: 24px;
  color: #94a3b8;
  font-size: 13px;
  letter-spacing: 1px;
}
.login-tip {
  text-align: center;
  color: #64748b;
  font-size: 12px;
}

/* 深色玻璃卡里，输入框/图标改成深色风格（只改视觉，不影响输入功能） */
.login-card :deep(.el-input__wrapper) {
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16) inset;
  transition: box-shadow 0.2s;
}
.login-card :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #409eff inset;
}
.login-card :deep(.el-input__inner),
.login-card :deep(.el-input__prefix) {
  color: #fff;
}
.login-card :deep(.el-input__inner::placeholder) {
  color: #64748b;
}

/* 屏幕太窄时（手机），藏掉床，只留卡片 */
@media (max-width: 900px) {
  .bed-scene {
    display: none;
  }
}
</style>
