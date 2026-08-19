// 极简真实后端：用于演示「一键切换真后端」
// 启动：npm run server  →  http://localhost:4000
// 前端配合：npm run dev:real（VITE_USE_MOCK=false，VITE_API_BASE=/api，Vite 把 /api 转发到这里）
// 接口与 src/mock/index.js 完全一致，前端业务代码零改动即可从 Mock 切到真后端。
import express from 'express'
import { DEFAULT_ROOMS, DEFAULT_REPAIRS } from '../src/mock/seed.js'

const app = express()
app.use(express.json())

// 实时请求日志：每次前端调接口，这里都会打印一行，方便「看见」后端在干活
app.use((req, res, next) => {
  const t = new Date().toLocaleTimeString('zh-CN')
  console.log(`[${t}] ${req.method} ${req.url}`)
  next()
})

// 内存数据（演示用，重启即恢复默认种子）
let rooms = JSON.parse(JSON.stringify(DEFAULT_ROOMS))
let repairs = JSON.parse(JSON.stringify(DEFAULT_REPAIRS))

// ===== 宿舍接口 =====
app.get('/rooms', (req, res) => res.json(rooms))

app.post('/rooms', (req, res) => {
  const room = { ...req.body, id: Date.now(), students: req.body.students || [] }
  rooms.push(room)
  res.json(rooms)
})

app.put('/rooms/:id', (req, res) => {
  const id = Number(req.params.id)
  rooms = rooms.map((r) => (r.id === id ? { ...r, ...req.body, id } : r))
  res.json(rooms)
})

app.delete('/rooms/:id', (req, res) => {
  const id = Number(req.params.id)
  rooms = rooms.filter((r) => r.id !== id)
  res.json(rooms)
})

// 批量导入学生入住名单：按 楼栋+宿舍号 分到已有宿舍，找不到则新建
app.post('/rooms/import-students', (req, res) => {
  const students = Array.isArray(req.body) ? req.body : req.body.students || []
  students.forEach((s) => {
    const room = rooms.find((r) => r.building === s.building && r.roomNo === s.roomNo)
    if (room) {
      if (!room.students.includes(s.name)) room.students.push(s.name)
      room.occupiedBeds = room.students.length
      if (room.occupiedBeds > room.totalBeds) room.totalBeds = room.occupiedBeds
    } else {
      rooms.push({
        id: Date.now() + Math.floor(Math.random() * 1000),
        building: s.building,
        roomNo: s.roomNo,
        totalBeds: 4,
        occupiedBeds: 1,
        leader: s.name,
        hygieneScore: 0,
        students: [s.name],
      })
    }
  })
  res.json(rooms)
})

// ===== 报修接口 =====
app.get('/repairs', (req, res) => res.json(repairs))

app.post('/repairs', (req, res) => {
  const repair = {
    ...req.body,
    id: Date.now(),
    status: 'pending',
    createTime: new Date().toISOString().slice(0, 10),
  }
  repairs.unshift(repair)
  res.json(repairs)
})

app.patch('/repairs/:id/status', (req, res) => {
  const id = Number(req.params.id)
  repairs = repairs.map((r) => (r.id === id ? { ...r, status: req.body.status } : r))
  res.json(repairs)
})

// ===== 重置数据 =====
app.post('/reset', (req, res) => {
  rooms = JSON.parse(JSON.stringify(DEFAULT_ROOMS))
  repairs = JSON.parse(JSON.stringify(DEFAULT_REPAIRS))
  // 与 Mock（src/mock/index.js）保持一致：返回 { rooms, repairs }，前端 resetData 会取 res.rooms / res.repairs
  res.json({ rooms, repairs })
})

// ===== 短信验证码登录（演示：不真发短信，验证码直接返回，存内存）=====
const smsCodes = {} // phone -> { code, expire, sentAt }
// 演示用：手机号 → 角色（真实项目拿手机号去数据库查用户再返回角色）
const PHONE_ROLE = {
  '13800000000': 'admin',
  '13800000001': 'dorm',
}

// 1) 发送验证码：生成 6 位码存内存，60 秒内不能重发；演示直接把码返回前端
app.post('/sms/send', (req, res) => {
  const { phone } = req.body
  if (!/^1[3-9]\d{9}$/.test(phone || '')) {
    return res.status(400).json({ error: '手机号格式不正确' })
  }
  const now = Date.now()
  const prev = smsCodes[phone]
  if (prev && now - prev.sentAt < 60000) {
    return res.status(429).json({ error: '60秒内不能重复发送' })
  }
  const code = String(Math.floor(100000 + Math.random() * 900000))
  smsCodes[phone] = { code, expire: now + 5 * 60 * 1000, sentAt: now }
  console.log(`[sms] 向 ${phone} 发送验证码: ${code}（演示，真实环境由短信网关下发）`)
  // 演示用：直接把验证码返回前端，方便看效果；真实项目绝不返回，由短信网关下发
  // 注意：字段用 smsCode，避免和前端「状态码 code」约定冲突导致拦截器误判为请求失败
  res.json({ smsCode: code, expire: 5 * 60 * 1000 })
})

// 2) 验证码登录：校验通过后返回用户身份（token + role + username）
app.post('/login-by-code', (req, res) => {
  const { phone, code } = req.body
  const rec = smsCodes[phone]
  if (!rec) return res.status(400).json({ error: '请先获取验证码' })
  if (Date.now() > rec.expire) return res.status(400).json({ error: '验证码已过期，请重新获取' })
  if (rec.code !== String(code)) return res.status(400).json({ error: '验证码错误' })
  delete smsCodes[phone] // 一次性消费
  const role = PHONE_ROLE[phone] || 'student'
  const labelMap = { admin: '超级管理员', dorm: '宿管', student: '学生' }
  res.json({
    token: 'real-token-' + Date.now(),
    role,
    username: phone,
    name: labelMap[role],
  })
})

const PORT = 4000
app.listen(PORT, () => {
  console.log(`真实后端已启动: http://localhost:${PORT}`)
})
