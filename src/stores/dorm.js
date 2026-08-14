import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/* ===== 数据仓库（Pinia）—— 整个项目的"数据中心" =====
 * 相当于小程序的 globalData，所有页面共享这份数据
 * 面试时可以说：我用 Pinia 做全局状态管理，统一管理宿舍和报修数据
 */

// ===== 模拟数据（默认宿舍列表）=====
// 因为项目没连后端，所以先用假数据，存到浏览器 localStorage
const defaultRooms = [
  { id: 1, building: '1号楼', roomNo: '101', totalBeds: 4, occupiedBeds: 3, leader: '张三', hygieneScore: 92, students: ['张三', '李四', '王五'] },
  { id: 2, building: '1号楼', roomNo: '102', totalBeds: 4, occupiedBeds: 4, leader: '赵六', hygieneScore: 88, students: ['赵六', '孙七', '周八', '吴九'] },
  { id: 3, building: '2号楼', roomNo: '201', totalBeds: 6, occupiedBeds: 5, leader: '郑十', hygieneScore: 75, students: ['郑十', '钱十一', '冯十二', '陈十三', '褚十四'] },
  { id: 4, building: '2号楼', roomNo: '202', totalBeds: 6, occupiedBeds: 2, leader: '卫十五', hygieneScore: 60, students: ['卫十五', '蒋十六'] },
  { id: 5, building: '3号楼', roomNo: '301', totalBeds: 4, occupiedBeds: 4, leader: '沈十七', hygieneScore: 95, students: ['沈十七', '韩十八', '杨十九', '朱二十'] },
  { id: 6, building: '3号楼', roomNo: '302', totalBeds: 4, occupiedBeds: 0, leader: '', hygieneScore: 0, students: [] },
]

// 模拟数据（默认报修列表）
const defaultRepairs = [
  { id: 1, roomNo: '101', building: '1号楼', content: '水龙头漏水', status: 'pending', createTime: '2026-06-10' },
  { id: 2, roomNo: '201', building: '2号楼', content: '空调不制冷', status: 'processing', createTime: '2026-06-12' },
  { id: 3, roomNo: '301', building: '3号楼', content: '灯泡坏了', status: 'done', createTime: '2026-06-08' },
]

// 定义并导出 Pinia 仓库（useDormStore 是仓库名，页面用 useDormStore() 获取）
export const useDormStore = defineStore('dorm', () => {    // ===== 注册仓库，告诉 Vue "这个仓库存在"=====
  // ===== State（数据）=====
  // ref = 响应式数据（Vue3 的 ref 包裹，数据变化页面自动更新）
  // 读取时优先从 localStorage 拿（刷新不丢），没有才用默认数据
  const rooms = ref(JSON.parse(localStorage.getItem('rooms')) || defaultRooms)
  const repairs = ref(JSON.parse(localStorage.getItem('repairs')) || defaultRepairs)

  // ===== 持久化：数据变化时自动存到 localStorage =====
  // localStorage 是浏览器本地存储，刷新页面数据不丢
  function saveRooms() { localStorage.setItem('rooms', JSON.stringify(rooms.value)) }
  function saveRepairs() { localStorage.setItem('repairs', JSON.stringify(repairs.value)) }

  // ===== 计算属性（面试加分点：computed 用法）=====
  // computed = 依赖别的数据自动算出来的值，依赖变了它自动重算，不用手动更新

  // 宿舍楼数：用 Set 去重，数出有几栋楼
  const totalBuildings = computed(() => {
    const set = new Set(rooms.value.map(r => r.building))
    return set.size  // → 3（1号楼/2号楼/3号楼）
  })

  // 房间总数：就是数组长度
  const totalRooms = computed(() => rooms.value.length)

  // 总床位数：reduce 累加所有房间的 totalBeds
  const totalBeds = computed(() => rooms.value.reduce((sum, r) => sum + r.totalBeds, 0))

  // 已入住床位数：累加所有房间的 occupiedBeds
  const totalOccupied = computed(() => rooms.value.reduce((sum, r) => sum + r.occupiedBeds, 0))

  // 入住率：已住 / 总床 * 100，四舍五入
  const occupancyRate = computed(() => {
    return totalBeds.value ? Math.round((totalOccupied.value / totalBeds.value) * 100) : 0
  })

  // 各楼栋入住率（给 Dashboard 柱状图用）
  // 把宿舍按楼栋分组，算出每栋的总床/已住/入住率
  const buildingStats = computed(() => {
    const map = {}
    rooms.value.forEach(r => {
      if (!map[r.building]) {
        map[r.building] = { totalBeds: 0, occupiedBeds: 0 }
      }
      map[r.building].totalBeds += r.totalBeds
      map[r.building].occupiedBeds += r.occupiedBeds
    })
    return Object.entries(map).map(([name, data]) => ({
      name,
      totalBeds: data.totalBeds,
      occupiedBeds: data.occupiedBeds,
      rate: data.totalBeds ? Math.round((data.occupiedBeds / data.totalBeds) * 100) : 0
    }))
  })

  // 卫生评分分布（给 Dashboard 饼图用）
  // 把宿舍按分数分档：优秀/良好/合格/未入住，统计每档有几间
  const hygieneDistribution = computed(() => {
    let excellent = 0, good = 0, pass = 0, unoccupied = 0
    rooms.value.forEach(r => {
      if (r.occupiedBeds === 0) { unoccupied++; return }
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

  // ===== Actions（面试重点：增删改查）=====

  // 新增宿舍
  function addRoom(room) {
    const maxId = rooms.value.length ? Math.max(...rooms.value.map(r => r.id)) : 0
    rooms.value.push({ ...room, id: maxId + 1, students: [] })  // 自动生成新id
    saveRooms()  // 存到本地
  }

  // 编辑宿舍：按 id 找到那间，用新数据覆盖
  function updateRoom(id, data) {
    const idx = rooms.value.findIndex(r => r.id === id)
    if (idx !== -1) {
      rooms.value[idx] = { ...rooms.value[idx], ...data }
      saveRooms()
    }
  }

  // 删除宿舍：filter 过滤掉指定 id 的
  function deleteRoom(id) {
    rooms.value = rooms.value.filter(r => r.id !== id)
    saveRooms()
  }

  // 新增报修
  function addRepair(repair) {
    const maxId = repairs.value.length ? Math.max(...repairs.value.map(r => r.id)) : 0
    const today = new Date().toISOString().slice(0, 10)  // 取今天的日期
    repairs.value.push({ ...repair, id: maxId + 1, status: 'pending', createTime: today })
    saveRepairs()
  }

  // 更新报修状态（待处理→处理中→已完成）
  function updateRepairStatus(id, status) {
    const item = repairs.value.find(r => r.id === id)
    if (item) {
      item.status = status
      saveRepairs()
    }
  }

  // 重置数据：恢复默认值（页面上的"重置"按钮用）
  function resetData() {
    rooms.value = [...defaultRooms]        // 宿舍全部恢复成默认6间
    repairs.value = [...defaultRepairs]       // 报修全部恢复成默认3条
    saveRooms()                       // 存localStorage
    saveRepairs()
  }

  // 导出所有数据和方法，页面才能用
  return {
    rooms, repairs,
    totalBuildings, totalRooms, totalBeds, totalOccupied, occupancyRate,
    buildingStats, hygieneDistribution,
    addRoom, updateRoom, deleteRoom,
    addRepair, updateRepairStatus,
    resetData
  }
})
