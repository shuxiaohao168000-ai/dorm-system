<template>
  <!-- 报修记录页：报修的新增 + 状态流转 -->
  <div class="repair-list">
    <el-card shadow="hover">
      <el-row justify="space-between" align="middle">
        <el-col :span="6">
          <el-select v-model="statusFilter" placeholder="筛选状态" clearable @change="table.handleSearch()">
            <el-option label="待处理" value="pending" />
            <el-option label="处理中" value="processing" />
            <el-option label="已完成" value="done" />
          </el-select>
        </el-col>
        <el-col :span="4" style="text-align: right">
          <el-button v-if="canOperate" type="primary" @click="openDialog">+ 新增报修</el-button>
        </el-col>
      </el-row>
    </el-card>

    <el-card shadow="hover" style="margin-top: 16px">
      <el-table :data="table.pagedList" stripe border>
        <el-table-column prop="building" label="楼栋" width="100" />
        <el-table-column prop="roomNo" label="房间号" width="100" />
        <el-table-column prop="content" label="报修内容" />
        <el-table-column prop="createTime" label="报修时间" width="120" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status].type">{{ statusMap[row.status].label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="canOperate" label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status !== 'done'"
              size="small"
              type="success"
              @click="handleStatusChange(row)"
            >
              {{ row.status === 'pending' ? '开始处理' : '标记完成' }}
            </el-button>
            <span v-else style="color: #67c23a; font-size: 12px">已完结</span>
          </template>
        </el-table-column>
      </el-table>
      <MyPagination v-model:page="table.page" v-model:page-size="table.pageSize" :total="table.total" />
    </el-card>

    <!-- 新增报修弹窗 -->
    <el-dialog v-model="dialogVisible" title="新增报修" width="450px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="楼栋" prop="building">
          <el-select v-model="form.building" placeholder="选择楼栋">
            <el-option v-for="b in buildingOptions" :key="b" :label="b" :value="b" />
          </el-select>
        </el-form-item>
        <el-form-item label="房间号" prop="roomNo">
          <el-input v-model="form.roomNo" placeholder="请输入房间号" />
        </el-form-item>
        <el-form-item label="报修内容" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="3" placeholder="请描述报修问题" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">提交</el-button>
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

const store = useDormStore()
const userStore = useUserStore()

const canOperate = computed(() => userStore.role === 'admin' || userStore.role === 'dorm')

// 状态映射
const statusMap = {
  pending: { label: '待处理', type: 'danger' },
  processing: { label: '处理中', type: 'warning' },
  done: { label: '已完成', type: 'success' },
}

const buildingOptions = computed(() => [...new Set(store.rooms.map((r) => r.building))])

// 状态筛选 → 源数据；分页交给 useTable
const statusFilter = ref('')
const baseList = computed(() =>
  !statusFilter.value ? store.repairs : store.repairs.filter((r) => r.status === statusFilter.value)
)
const table = useTable(baseList)

async function handleStatusChange(row) {
  const next = row.status === 'pending' ? 'processing' : 'done'
  await store.updateRepairStatus(row.id, next)
  ElMessage.success(`状态已更新为：${statusMap[next].label}`)
}

// 新增弹窗
const dialogVisible = ref(false)
const formRef = ref(null)
const form = reactive({ building: '', roomNo: '', content: '' })
const rules = {
  building: [{ required: true, message: '请选择楼栋', trigger: 'change' }],
  roomNo: [{ required: true, message: '请输入房间号', trigger: 'blur' }],
  content: [{ required: true, message: '请描述报修内容', trigger: 'blur' }],
}

function openDialog() {
  Object.assign(form, { building: '', roomNo: '', content: '' })
  dialogVisible.value = true
}

async function handleSubmit() {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    await store.addRepair({ ...form })
    ElMessage.success('报修提交成功')
    dialogVisible.value = false
  })
}
</script>
