<template>
  <!-- 宿舍管理页：宿舍列表的增删改查（面试重点） -->
  <div class="dorm-manage">
    <el-card shadow="hover">
      <!-- 搜索栏 + 操作按钮 -->
      <el-row :gutter="16" align="middle">
        <el-col :span="6">
          <el-input v-model="table.keyword" placeholder="搜索房间号/宿舍长" clearable prefix-icon="Search" />
        </el-col>
        <el-col :span="4">
          <el-select v-model="searchBuilding" placeholder="筛选楼栋" clearable @change="table.handleSearch()">
            <el-option v-for="b in buildingOptions" :key="b" :label="b" :value="b" />
          </el-select>
        </el-col>
        <el-col :span="14" style="text-align: right">
          <el-button v-if="canOperate" type="primary" @click="openDialog('add')">+ 新增宿舍</el-button>
          <el-button v-if="isAdmin" type="danger" plain @click="handleReset">重置数据</el-button>
          <el-button v-if="canOperate" type="success" plain @click="exportStudents">导出Excel</el-button>
          <el-button v-if="canOperate" type="warning" plain @click="triggerImport">导入Excel</el-button>
          <input ref="fileInput" type="file" accept=".xlsx,.xls" style="display: none" @change="onFileChange" />
        </el-col>
      </el-row>
    </el-card>

    <!-- 宿舍表格 -->
    <el-card shadow="hover" style="margin-top: 16px">
      <el-table :data="table.pagedList" stripe border style="width: 100%">
        <el-table-column prop="building" label="楼栋" width="100" />
        <el-table-column prop="roomNo" label="房间号" width="100" />
        <el-table-column label="床位使用" width="120">
          <template #default="{ row }">
            <span>{{ row.occupiedBeds }} / {{ row.totalBeds }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="leader" label="宿舍长" width="100" />
        <el-table-column label="卫生评分" width="120">
          <template #default="{ row }">
            <el-tag :type="row.hygieneScore >= 90 ? 'success' : row.hygieneScore >= 75 ? 'warning' : 'danger'">
              {{ row.hygieneScore }}分
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="入住学生">
          <template #default="{ row }">
            <span v-if="row.students.length">{{ row.students.join('、') }}</span>
            <span v-else style="color: #999">暂无入住</span>
          </template>
        </el-table-column>
        <!-- 操作列：学生无操作权限，整列隐藏 -->
        <el-table-column v-if="canOperate" label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canOperate" size="small" type="primary" @click="openDialog('edit', row)">编辑</el-button>
            <el-button v-if="isAdmin" size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <!-- 通用分页 -->
      <MyPagination v-model:page="table.page" v-model:page-size="table.pageSize" :total="table.total" />
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogType === 'add' ? '新增宿舍' : '编辑宿舍'" width="500px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="楼栋" prop="building">
          <el-input v-model="form.building" placeholder="如：1号楼" />
        </el-form-item>
        <el-form-item label="房间号" prop="roomNo">
          <el-input v-model="form.roomNo" placeholder="如：101" />
        </el-form-item>
        <el-form-item label="总床位" prop="totalBeds">
          <el-input-number v-model="form.totalBeds" :min="1" :max="12" />
        </el-form-item>
        <el-form-item label="已住人数" prop="occupiedBeds">
          <el-input-number v-model="form.occupiedBeds" :min="0" :max="form.totalBeds" />
        </el-form-item>
        <el-form-item label="宿舍长" prop="leader">
          <el-input v-model="form.leader" placeholder="请输入宿舍长姓名" />
        </el-form-item>
        <el-form-item label="卫生评分" prop="hygieneScore">
          <el-input-number v-model="form.hygieneScore" :min="0" :max="100" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 删除确认弹窗（通用组件） -->
    <MyConfirm v-model="deleteVisible" title="删除确认" :message="deleteMsg" @confirm="confirmDelete" />

    <!-- 重置确认弹窗（通用组件） -->
    <MyConfirm
      v-model="resetVisible"
      title="重置确认"
      message="确定重置所有数据吗？将恢复到初始的 6 间宿舍和 3 条报修。"
      :loading="resetLoading"
      @confirm="confirmReset"
    />

    <!-- 导入失败回显弹窗 -->
    <el-dialog v-model="importDialogVisible" title="导入未成功，以下行有问题" width="480px">
      <el-table :data="importErrors" border>
        <el-table-column prop="line" label="行号" width="80" />
        <el-table-column prop="reason" label="原因" />
      </el-table>
      <template #footer>
        <el-button type="primary" @click="importDialogVisible = false">我知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useDormStore } from '../stores/dorm'
import { useUserStore } from '../stores/user'
import { ElMessage } from 'element-plus'
import { useTable } from '../hooks/useTable'
import MyPagination from '../components/MyPagination.vue'
import MyConfirm from '../components/MyConfirm.vue'
import { exportRooms, parseStudentExcel } from '../utils/excel'

const store = useDormStore()
const userStore = useUserStore()

// 权限标志
const isAdmin = computed(() => userStore.role === 'admin')
const canOperate = computed(() => userStore.role === 'admin' || userStore.role === 'dorm')

// 楼栋筛选（与关键字搜索分开：楼栋走单独过滤，关键字走 useTable）
const searchBuilding = ref('')
const buildingOptions = computed(() => [...new Set(store.rooms.map((r) => r.building))])
// 源数据 = 仅按楼栋过滤后的列表，分页/关键字交给 useTable
const baseList = computed(() =>
  store.rooms.filter((r) => !searchBuilding.value || r.building === searchBuilding.value)
)
const table = useTable(baseList)

// ===== 新增/编辑弹窗 =====
const dialogVisible = ref(false)
const dialogType = ref('add')
const editingId = ref(null)
const formRef = ref(null)
const form = reactive({ building: '', roomNo: '', totalBeds: 4, occupiedBeds: 0, leader: '', hygieneScore: 80 })
const rules = {
  building: [{ required: true, message: '请输入楼栋', trigger: 'blur' }],
  roomNo: [{ required: true, message: '请输入房间号', trigger: 'blur' }],
  totalBeds: [{ required: true, message: '请输入总床位数', trigger: 'change' }],
}

function openDialog(type, row) {
  dialogType.value = type
  dialogVisible.value = true
  if (type === 'edit' && row) {
    editingId.value = row.id
    Object.assign(form, {
      building: row.building,
      roomNo: row.roomNo,
      totalBeds: row.totalBeds,
      occupiedBeds: row.occupiedBeds,
      leader: row.leader,
      hygieneScore: row.hygieneScore,
    })
  } else {
    editingId.value = null
    Object.assign(form, { building: '', roomNo: '', totalBeds: 4, occupiedBeds: 0, leader: '', hygieneScore: 80 })
  }
}

async function handleSubmit() {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    if (dialogType.value === 'add') {
      await store.addRoom({ ...form })
      ElMessage.success('新增成功')
    } else {
      await store.updateRoom(editingId.value, { ...form })
      ElMessage.success('编辑成功')
    }
    dialogVisible.value = false
  })
}

// ===== 删除（通用确认组件）=====
const deleteVisible = ref(false)
const deleteTarget = ref(null)
const deleteMsg = ref('')
function handleDelete(row) {
  deleteTarget.value = row
  deleteMsg.value = `确定删除 ${row.building} ${row.roomNo} 吗？此操作不可恢复。`
  deleteVisible.value = true
}
async function confirmDelete() {
  await store.deleteRoom(deleteTarget.value.id)
  ElMessage.success('删除成功')
  deleteVisible.value = false
}

// ===== 重置（通用确认组件）=====
const resetVisible = ref(false)
const resetLoading = ref(false)
function handleReset() {
  resetVisible.value = true
}
async function confirmReset() {
  resetLoading.value = true
  await store.resetData()
  resetLoading.value = false
  resetVisible.value = false
  ElMessage.success('数据已重置')
}

// ===== Excel 导出 / 导入 =====
function exportStudents() {
  exportRooms(store.rooms)
  ElMessage.success('导出成功')
}

const fileInput = ref(null)
function triggerImport() {
  fileInput.value.click()
}
async function onFileChange(e) {
  const file = e.target.files[0]
  if (!file) return
  await handleImport(file)
  e.target.value = '' // 重置，允许重复导入同一文件
}

const importDialogVisible = ref(false)
const importErrors = ref([])

async function handleImport(file) {
  let rows = []
  try {
    rows = await parseStudentExcel(file)
  } catch (err) {
    ElMessage.error('Excel 解析失败')
    return
  }
  if (!rows.length) {
    ElMessage.warning('Excel 没有数据')
    return
  }
  // 校验：必填 + 学号去重
  const errors = []
  const valid = []
  const seen = new Set()
  rows.forEach((row, i) => {
    const line = i + 2 // 表头占第 1 行，数据从第 2 行起
    const studentId = String(row['学号'] ?? '').trim()
    const name = String(row['姓名'] ?? '').trim()
    const building = String(row['楼栋'] ?? '').trim()
    const roomNo = String(row['宿舍号'] ?? '').trim()
    if (!studentId || !name || !building || !roomNo) {
      errors.push({ line, reason: '必填缺失（学号/姓名/楼栋/宿舍号）' })
      return
    }
    if (seen.has(studentId)) {
      errors.push({ line, reason: `学号 ${studentId} 重复` })
      return
    }
    seen.add(studentId)
    valid.push({ studentId, name, building, roomNo })
  })

  if (errors.length) {
    importErrors.value = errors
    importDialogVisible.value = true
    return
  }
  await store.importStudents(valid)
  ElMessage.success(`成功导入 ${valid.length} 名学生`)
  importDialogVisible.value = false
}
</script>
