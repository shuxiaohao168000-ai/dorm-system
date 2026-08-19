// 默认种子数据：首次进入项目（localStorage 为空）时使用
// 同时被「数据仓库」和「Mock 接口」引用，保证两端数据一致，避免漂移
export const DEFAULT_ROOMS = [
  { id: 1, building: '1号楼', roomNo: '101', totalBeds: 4, occupiedBeds: 3, leader: '张三', hygieneScore: 92, students: ['张三', '李四', '王五'] },
  { id: 2, building: '1号楼', roomNo: '102', totalBeds: 4, occupiedBeds: 4, leader: '赵六', hygieneScore: 88, students: ['赵六', '孙七', '周八', '吴九'] },
  { id: 3, building: '2号楼', roomNo: '201', totalBeds: 6, occupiedBeds: 5, leader: '郑十', hygieneScore: 75, students: ['郑十', '钱十一', '冯十二', '陈十三', '褚十四'] },
  { id: 4, building: '2号楼', roomNo: '202', totalBeds: 6, occupiedBeds: 2, leader: '卫十五', hygieneScore: 60, students: ['卫十五', '蒋十六'] },
  { id: 5, building: '3号楼', roomNo: '301', totalBeds: 4, occupiedBeds: 4, leader: '沈十七', hygieneScore: 95, students: ['沈十七', '韩十八', '杨十九', '朱二十'] },
  { id: 6, building: '3号楼', roomNo: '302', totalBeds: 4, occupiedBeds: 0, leader: '', hygieneScore: 0, students: [] },
]

export const DEFAULT_REPAIRS = [
  { id: 1, roomNo: '101', building: '1号楼', content: '水龙头漏水', status: 'pending', createTime: '2026-06-10' },
  { id: 2, roomNo: '201', building: '2号楼', content: '空调不制冷', status: 'processing', createTime: '2026-06-12' },
  { id: 3, roomNo: '301', building: '3号楼', content: '灯泡坏了', status: 'done', createTime: '2026-06-08' },
]
