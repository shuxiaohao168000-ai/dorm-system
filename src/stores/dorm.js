import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import request from '../utils/request'
import { DEFAULT_ROOMS, DEFAULT_REPAIRS } from '../mock/seed'

/* ===== 数据仓库（Pinia）—— 整个项目的"数据中心" =====
 * 数据现在全部通过 request（Axios 封装）走接口获取，
 * 真实后端就绪后只需切换 baseURL，这里的业务代码不需要改。
 * 面试讲：状态管理 + 接口请求分离，页面只依赖仓库，仓库只依赖 request。
 */

export const useDormStore = defineStore('dorm', () => {
  // ===== State =====
  const rooms = ref([...DEFAULT_ROOMS])      // 先给默认，接口返回后会覆盖（避免首屏空白）
  const repairs = ref([...DEFAULT_REPAIRS])

  // ===== 拉取（初始化时调用）=====
  async function fetchRooms() {
    rooms.value = await request.get('/rooms')
  }
  async function fetchRepairs() {
    repairs.value = await request.get('/repairs')
  }

  // ===== 计算属性（面试加分点：computed 用法）=====
  const totalBuildings = computed(() => new Set(rooms.value.map((r) => r.building)).size)
  const totalRooms = computed(() => rooms.value.length)
  const totalBeds = computed(() => rooms.value.reduce((sum, r) => sum + r.totalBeds, 0))
  const totalOccupied = computed(() => rooms.value.reduce((sum, r) => sum + r.occupiedBeds, 0))
  const occupancyRate = computed(() =>
    totalBeds.value ? Math.round((totalOccupied.value / totalBeds.value) * 100) : 0
  )

  // 各楼栋入住率（柱状图）
  const buildingStats = computed(() => {
    const map = {}
    rooms.value.forEach((r) => {
      if (!map[r.building]) map[r.building] = { totalBeds: 0, occupiedBeds: 0 }
      map[r.building].totalBeds += r.totalBeds
      map[r.building].occupiedBeds += r.occupiedBeds
    })
    return Object.entries(map).map(([name, data]) => ({
      name,
      totalBeds: data.totalBeds,
      occupiedBeds: data.occupiedBeds,
      rate: data.totalBeds ? Math.round((data.occupiedBeds / data.totalBeds) * 100) : 0,
    }))
  })

  // 卫生评分分布（饼图）
  const hygieneDistribution = computed(() => {
    let excellent = 0,
      good = 0,
      pass = 0,
      unoccupied = 0
    rooms.value.forEach((r) => {
      if (r.occupiedBeds === 0) {
        unoccupied++
        return
      }
      if (r.hygieneScore >= 90) excellent++
      else if (r.hygieneScore >= 75) good++
      else pass++
    })
    return [
      { name: '优秀(≥90)', value: excellent },
      { name: '良好(≥75)', value: good },
      { name: '合格(<75)', value: pass },
      { name: '未入住', value: unoccupied },
    ]
  })

  // 空置宿舍统计（新增图表用）
  const emptyStats = computed(() => {
    const map = {}
    rooms.value.forEach((r) => {
      if (!map[r.building]) map[r.building] = { total: 0, empty: 0 }
      map[r.building].total++
      if (r.occupiedBeds === 0) map[r.building].empty++
    })
    return Object.entries(map).map(([name, d]) => ({ name, empty: d.empty, total: d.total }))
  })

  // ===== Actions（增删改查，全部走接口）=====
  async function addRoom(room) {
    rooms.value = await request.post('/rooms', room)
  }
  async function updateRoom(id, data) {
    rooms.value = await request.put(`/rooms/${id}`, data)
  }
  async function deleteRoom(id) {
    rooms.value = await request.delete(`/rooms/${id}`)
  }
  async function importStudents(students) {
    rooms.value = await request.post('/rooms/import-students', students)
  }
  async function addRepair(repair) {
    repairs.value = await request.post('/repairs', repair)
  }
  async function updateRepairStatus(id, status) {
    repairs.value = await request.patch(`/repairs/${id}/status`, { status })
  }
  async function resetData() {
    const res = await request.post('/reset')
    rooms.value = res.rooms
    repairs.value = res.repairs
  }

  // 初始化：进入项目先拉一次数据
  fetchRooms()
  fetchRepairs()

  return {
    rooms,
    repairs,
    totalBuildings,
    totalRooms,
    totalBeds,
    totalOccupied,
    occupancyRate,
    buildingStats,
    hygieneDistribution,
    emptyStats,
    addRoom,
    updateRoom,
    deleteRoom,
    importStudents,
    addRepair,
    updateRepairStatus,
    resetData,
  }
})
