<template>
  <!-- 首页看板：数据统计 + 图表展示（面试重点：ECharts） -->
  <div class="dashboard">
    <!-- 4个统计卡片：v-for 循环 statCards 数组渲染 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :span="6" v-for="card in statCards" :key="card.label">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value" :style="{ color: card.color }">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域：左柱状图 + 右饼图 -->
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="14">
        <el-card shadow="hover">
          <template #header>各楼栋入住率</template>
          <!-- ref 标记容器：JS里用这个ref找到div画图 -->
          <div ref="barChartRef" style="height: 350px"></div>
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card shadow="hover">
          <template #header>卫生评分分布</template>
          <div ref="pieChartRef" style="height: 350px"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'  // 生命周期钩子 + watch（监听器）
import { useDormStore } from '../stores/dorm'   // 数据仓库
import * as echarts from 'echarts'              // 图表库

const store = useDormStore()

// 统计卡片数据：全部来自仓库的computed（自动算好的）
// value = 直接拼接好的"数字+单位"字符串
const statCards = computed(() => [
  { label: '宿舍楼数', value: `${store.totalBuildings}栋`, color: '#409eff' },      // 蓝
  { label: '房间总数', value: `${store.totalRooms}间`, color: '#67c23a' },         // 绿
  { label: '已入住床位', value: `${store.totalOccupied}/${store.totalBeds}床`, color: '#e6a23c' }, // 橙
  { label: '入住率', value: `${store.occupancyRate}%`, color: '#f56c6c' },  // 红
])

// ===== ECharts 图表 =====
const barChartRef = ref(null)   // 柱状图容器
const pieChartRef = ref(null)   // 饼图容器
let barChart = null
let pieChart = null

// 初始化柱状图：各楼栋入住率
function initBarChart() {
  barChart = echarts.init(barChartRef.value)   // 在div里创建图表
  const stats = store.buildingStats            // 从仓库拿数据
  barChart.setOption({
    tooltip: { trigger: 'axis' },              // 悬停提示
    xAxis: { type: 'category', data: stats.map(s => s.name) },  // X轴=楼栋名
    yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },  // Y轴=百分比
    series: [{
      name: '入住率',
      type: 'bar',                             // 柱状图
      data: stats.map(s => s.rate),            // 数据=每栋入住率
      itemStyle: {
        // 柱子的渐变颜色（蓝色渐变）
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#409eff' },
          { offset: 1, color: '#79bbff' }
        ])
      },
      barWidth: '40%'                          // 柱子宽度
    }]
  })
}

// 初始化饼图：卫生评分分布
function initPieChart() {
  pieChart = echarts.init(pieChartRef.value)
  const data = store.hygieneDistribution       // 从仓库拿数据
  pieChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}间 ({d}%)' },  // 悬停显示
    legend: { bottom: 0 },                     // 图例在底部
    series: [{
      type: 'pie',                             // 饼图
      radius: ['40%', '65%'],                  // 环形（内40%外65%）
      data,
      label: { formatter: '{b}\n{d}%' },       // 标签显示名称+百分比
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } }
    }]
  })
}

// 窗口大小变化时图表自适应
function handleResize() {
  barChart?.resize()   // 问号? = 存在才调用（防报错）
  pieChart?.resize()
}

// 页面挂载后执行：创建两个图表 + 监听窗口变化
onMounted(() => {
  initBarChart()
  initPieChart()
  window.addEventListener('resize', handleResize)
})

// ===== 图表响应式更新：数据一变，图表自动重画 =====
// 面试点：ECharts 不在 Vue 响应式系统里，所以要用 watch 手动触发重绘
watch(() => store.buildingStats, () => initBarChart())      // 柱状图：楼栋数据变了就重画
watch(() => store.hygieneDistribution, () => initPieChart()) // 饼图：卫生分布变了就重画

// 页面销毁前执行：移除监听 + 释放图表（防止内存泄漏）
onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  barChart?.dispose()           // 销毁柱状图实例
  pieChart?.dispose()           // 销毁饼图实例
})
</script>

<style lang="scss" scoped>
.stat-card {
  text-align: center;
  cursor: default;
  .stat-value {   /* 大数字 */
    font-size: 32px;
    font-weight: bold;
  }
  .stat-label {   /* 小标签 */
    margin-top: 8px;
    color: #999;
    font-size: 14px;
  }
}
</style>
