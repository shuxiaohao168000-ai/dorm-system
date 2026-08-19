import request from '../utils/request'
import MockAdapter from 'axios-mock-adapter'
import { DEFAULT_ROOMS, DEFAULT_REPAIRS } from './seed'

/* ===== Mock 接口层 =====
 * 作用：在没有真实后端的情况下，用 axios-mock-adapter 拦截请求，把数据落在本地的 localStorage。
 * 真后端模式（VITE_USE_MOCK==='false'）下，本文件不注册任何 Mock，请求直接走 VITE_API_BASE，
 * 由 Vite proxy 转发到 Express 真后端，业务代码零改动。
 */

// 真后端模式：跳过 Mock，前端请求直接打到 VITE_API_BASE（默认 /api，由 vite proxy 转发）
if (import.meta.env.VITE_USE_MOCK === 'false') {
  console.log('[mock] 已禁用，使用真实后端（请求走 VITE_API_BASE=%s）', import.meta.env.VITE_API_BASE)
} else {
  const mock = new MockAdapter(request, { delayResponse: 300 })

  const LS_ROOMS = 'rooms'
  const LS_REPAIRS = 'repairs'

  function read(key) {
    return JSON.parse(localStorage.getItem(key) || 'null')
  }
  function write(key, val) {
    localStorage.setItem(key, JSON.stringify(val))
  }
  function ensureInit() {
    if (!localStorage.getItem(LS_ROOMS)) write(LS_ROOMS, DEFAULT_ROOMS)
    if (!localStorage.getItem(LS_REPAIRS)) write(LS_REPAIRS, DEFAULT_REPAIRS)
  }
  function nextId(list) {
    return list.length ? Math.max(...list.map((i) => i.id)) + 1 : 1
  }
  const ok = (data) => [200, { code: 200, data }]

  ensureInit()

  // ===== 宿舍接口 =====
  mock.onGet('/rooms').reply(() => ok(read(LS_ROOMS)))

  mock.onPost('/rooms').reply((config) => {
    const body = JSON.parse(config.data)
    const rooms = read(LS_ROOMS)
    rooms.push({ ...body, id: nextId(rooms), students: body.students || [] })
    write(LS_ROOMS, rooms)
    return ok(rooms)
  })

  mock.onPut(/\/rooms\/\d+$/).reply((config) => {
    const id = Number(config.url.split('/').pop())
    const body = JSON.parse(config.data)
    const rooms = read(LS_ROOMS)
    const idx = rooms.findIndex((r) => r.id === id)
    if (idx !== -1) rooms[idx] = { ...rooms[idx], ...body }
    write(LS_ROOMS, rooms)
    return ok(rooms)
  })

  mock.onDelete(/\/rooms\/\d+$/).reply((config) => {
    const id = Number(config.url.split('/').pop())
    const rooms = read(LS_ROOMS).filter((r) => r.id !== id)
    write(LS_ROOMS, rooms)
    return ok(rooms)
  })

  // 批量导入学生入住名单：自动分到已有宿舍或新建宿舍
  mock.onPost('/rooms/import-students').reply((config) => {
    const students = JSON.parse(config.data)
    const rooms = read(LS_ROOMS)
    students.forEach((s) => {
      const room = rooms.find((r) => r.building === s.building && r.roomNo === s.roomNo)
      if (room) {
        if (!room.students.includes(s.name)) room.students.push(s.name)
        room.occupiedBeds = room.students.length
        if (room.occupiedBeds > room.totalBeds) room.totalBeds = room.occupiedBeds
      } else {
        rooms.push({
          id: nextId(rooms),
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
    write(LS_ROOMS, rooms)
    return ok(rooms)
  })

  // ===== 报修接口 =====
  mock.onGet('/repairs').reply(() => ok(read(LS_REPAIRS)))

  mock.onPost('/repairs').reply((config) => {
    const body = JSON.parse(config.data)
    const repairs = read(LS_REPAIRS)
    const today = new Date().toISOString().slice(0, 10)
    repairs.push({ ...body, id: nextId(repairs), status: 'pending', createTime: today })
    write(LS_REPAIRS, repairs)
    return ok(repairs)
  })

  mock.onPatch(/\/repairs\/\d+\/status$/).reply((config) => {
    const id = Number(config.url.split('/')[2])
    const body = JSON.parse(config.data)
    const repairs = read(LS_REPAIRS)
    const item = repairs.find((r) => r.id === id)
    if (item) item.status = body.status
    write(LS_REPAIRS, repairs)
    return ok(repairs)
  })

  // ===== 重置数据 =====
  mock.onPost('/reset').reply(() => {
    write(LS_ROOMS, DEFAULT_ROOMS)
    write(LS_REPAIRS, DEFAULT_REPAIRS)
    return ok({ rooms: read(LS_ROOMS), repairs: read(LS_REPAIRS) })
  })

  // ===== 短信验证码登录（Mock 模式，与真后端接口一致）=====
  const mockSms = {} // phone -> code（演示用，存内存）
  mock.onPost('/sms/send').reply((config) => {
    const { phone } = JSON.parse(config.data)
    if (!/^1[3-9]\d{9}$/.test(phone || '')) return [400, { error: '手机号格式不正确' }]
    const code = String(Math.floor(100000 + Math.random() * 900000))
    mockSms[phone] = code
    return ok({ smsCode: code })
  })
  mock.onPost('/login-by-code').reply((config) => {
    const { phone, code } = JSON.parse(config.data)
    if (mockSms[phone] !== String(code)) return [400, { error: '验证码错误' }]
    delete mockSms[phone]
    const role = phone === '13800000000' ? 'admin' : phone === '13800000001' ? 'dorm' : 'student'
    return ok({ token: 'mock-token-' + Date.now(), role, username: phone })
  })
}
