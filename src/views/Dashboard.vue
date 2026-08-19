<template>
  <!-- 首页看板：数据统计 + 图表展示（面试重点：ECharts） -->
  <div class="dashboard">
    <!-- 顶部：统计卡片 + 实时刷新开关 -->
    <el-row :gutter="20" align="middle">
      <el-col :span="18">
        <el-row :gutter="20" class="stat-cards">
          <el-col :span="6" v-for="card in statCards" :key="card.label">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-value" :style="{ color: card.color }">{{ card.value }}</div>
              <div class="stat-label">{{ card.label }}</div>
            </el-card>
          </el-col>
        </el-row>
      </el-col>
      <el-col :span="6" style="text-align: right">
        <el-button :type="liveOn ? 'danger' : 'primary'" @click="toggleLive">
          {{ liveOn ? '停止实时刷新' : '模拟实时数据' }}
        </el-button>
      </el-col>
    </el-row>

    <!-- 图表区：入住率柱状图 + 卫生分布饼图 + 空置宿舍统计 -->
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header>各楼栋入住率</template>
          <div ref="barChartRef" style="height: 320px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header>卫生评分分布</template>
          <div ref="pieChartRef" style="height: 320px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header>各楼栋空置宿舍</template>
          <div ref="emptyChartRef" style="height: 320px"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useDormStore } from '../stores/dorm'
import * as echarts from 'echarts'

const store = useDormStore()

const statCards = computed(() => [
  { label: '宿舍楼数', value: `${store.totalBuildings}栋`, color: '#409eff' },
  { label: '房间总数', value: `${store.totalRooms}间`, color: '#67c23a' },
  { label: '已入住床位', value: `${store.totalOccupied}/${store.totalBeds}床`, color: '#e6a23c' },
  { label: '入住率', value: `${store.occupancyRate}%`, color: '#f56c6c' },
])

// ===== ECharts 图表 =====
const barChartRef = ref(null)
const pieChartRef = ref(null)
const emptyChartRef = ref(null)
let barChart = null
let pieChart = null
let emptyChart = null

function renderBarChart() {
  const stats = store.buildingStats
  const option = {
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: stats.map((s) => s.name) },
    yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
    series: [
      {
        name: '入住率',
        type: 'bar',
        data: stats.map((s) => s.rate),
        barWidth: '40%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#409eff' },
            { offset: 1, color: '#79bbff' },
          ]),
        },
      },
    ],
  }
  if (!barChart) barChart = echarts.init(barChartRef.value)
  barChart.setOption(option)
}

function renderPieChart() {
  const data = store.hygieneDistribution
  const option = {
    tooltip: { trigger: 'item', formatter: '{b}: {c}间 ({d}%)' },
    // 图例放在下方，并留出与饼图的间距
    legend: { bottom: 4, left: 'center' },
    series: [
      {
        type: 'pie',
        radius: ['38%', '60%'],
        // 饼图整体上移，给底部图例让出空间
        center: ['50%', '42%'],
        data,
        // 标签只显示百分比（短），详细名称+数量靠悬浮 tooltip 查看
        label: { formatter: '{d}%', fontSize: 12 },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
      },
    ],
  }
  if (!pieChart) pieChart = echarts.init(pieChartRef.value)
  pieChart.setOption(option)
}

function renderEmptyChart() {
  const stats = store.emptyStats
  const option = {
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: stats.map((s) => s.name) },
    yAxis: { type: 'value', name: '间' },
    series: [
      {
        name: '空置宿舍',
        type: 'bar',
        data: stats.map((s) => s.empty),
        barWidth: '40%',
        itemStyle: { color: '#f56c6c' },
      },
    ],
  }
  if (!emptyChart) emptyChart = echarts.init(emptyChartRef.value)
  emptyChart.setOption(option)
}

function handleResize() {
  barChart?.resize()
  pieChart?.resize()
  emptyChart?.resize()
}

// ===== 实时刷新演示 =====
// 定时器随机微调一间宿舍的入住人数，触发 computed → watch → 图表自动重绘（数据联动）
const liveOn = ref(false)
let liveTimer = null

function toggleLive() {
  if (liveOn.value) {
    clearInterval(liveTimer)
    liveTimer = null
    liveOn.value = false
    return
  }
  liveOn.value = true
  liveTimer = setInterval(() => {
    const list = store.rooms
    if (!list.length) return
    const room = list[Math.floor(Math.random() * list.length)]
    const delta = Math.random() > 0.5 ? 1 : -1
    room.occupiedBeds = Math.max(0, Math.min(room.totalBeds, room.occupiedBeds + delta))
  }, 1500)
}

onMounted(() => {
  renderBarChart()
  renderPieChart()
  renderEmptyChart()
  window.addEventListener('resize', handleResize)
})

// 面试点：ECharts 不在 Vue 响应式系统里，需用 watch 手动触发重绘
watch(() => store.buildingStats, renderBarChart)
watch(() => store.hygieneDistribution, renderPieChart)
watch(() => store.emptyStats, renderEmptyChart)

// 页面销毁前：移除监听 + 清定时器 + 销毁图表（防止内存泄漏）
onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  clearInterval(liveTimer)
  barChart?.dispose()
  pieChart?.dispose()
  emptyChart?.dispose()
})
</script>

<style lang="scss" scoped>
.stat-card {
  text-align: center;
  cursor: default;
  .stat-value {
    font-size: 32px;
    font-weight: bold;
  }
  .stat-label {
    margin-top: 8px;
    color: #999;
    font-size: 14px;
  }
}
</style>
