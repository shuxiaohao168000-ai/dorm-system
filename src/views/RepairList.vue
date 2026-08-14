<template>
  <!-- 报修记录页：报修的 新增 + 状态流转（和宿舍管理几乎一样，多一个状态） -->
  <div class="repair-list">
    <!-- 操作栏：状态筛选 + 新增报修 -->
    <el-card shadow="hover">
      <el-row justify="space-between" align="middle">
        <el-col :span="6">
          <!-- 状态筛选下拉：待处理/处理中/已完成 -->
          <el-select v-model="statusFilter" placeholder="筛选状态" clearable>
            <el-option label="待处理" value="pending" />
            <el-option label="处理中" value="processing" />
            <el-option label="已完成" value="done" />
          </el-select>
        </el-col>
        <el-col :span="4" style="text-align: right">
          <el-button type="primary" @click="openDialog">+ 新增报修</el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 报修表格 -->
    <el-card shadow="hover" style="margin-top: 16px">
      <el-table :data="filteredRepairs" stripe border>
        <el-table-column prop="building" label="楼栋" width="100" />
        <el-table-column prop="roomNo" label="房间号" width="100" />
        <el-table-column prop="content" label="报修内容" />
        <el-table-column prop="createTime" label="报修时间" width="120" />
        <!-- 状态列：用映射对象决定颜色和文字 -->
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status].type">{{ statusMap[row.status].label }}</el-tag>
          </template>
        </el-table-column>
        <!-- 操作列：待处理→开始处理，处理中→标记完成，已完成→显示"已完结" -->
        <el-table-column label="操作" width="180" fixed="right">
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
    </el-card>

    <!-- 新增报修弹窗 -->
    <el-dialog v-model="dialogVisible" title="新增报修" width="450px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="楼栋" prop="building">
          <!-- 楼栋选择：从宿舍数据里去重得出 -->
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
import { ElMessage } from 'element-plus'

const store = useDormStore()

// 状态映射（面试小技巧：用对象映射替代 if-else 判断）
// 每个状态对应：显示文字 + 标签颜色
const statusMap = {
  pending: { label: '待处理', type: 'danger' },      // 红
  processing: { label: '处理中', type: 'warning' },  // 黄
  done: { label: '已完成', type: 'success' },        // 绿
}

// 楼栋选项：从宿舍数据里去重（复用了仓库的rooms）
const buildingOptions = computed(() => [...new Set(store.rooms.map(r => r.building))])

// 筛选：选了什么状态就显示什么状态的报修
const statusFilter = ref('')
const filteredRepairs = computed(() => {
  if (!statusFilter.value) return store.repairs   // 没选=显示全部
  return store.repairs.filter(r => r.status === statusFilter.value)
})

// 状态流转：待处理→处理中→已完成（点一次前进一级）
function handleStatusChange(row) {
  const next = row.status === 'pending' ? 'processing' : 'done'// 如果当前状态是"待处理"
  store.updateRepairStatus(row.id, next)   // 调仓库方法更新
  ElMessage.success(`状态已更新为：${statusMap[next].label}`)
}

// 新增弹窗相关
const dialogVisible = ref(false)
const formRef = ref(null)
const form = reactive({ building: '', roomNo: '', content: '' })
const rules = {
  building: [{ required: true, message: '请选择楼栋', trigger: 'change' }],
  roomNo: [{ required: true, message: '请输入房间号', trigger: 'blur' }],
  content: [{ required: true, message: '请描述报修内容', trigger: 'blur' }],
}

// 打开弹窗：清空表单
function openDialog() {                 //+ 新增报修"按钮
  Object.assign(form, { building: '', roomNo: '', content: '' })
  dialogVisible.value = true
}

// 提交：校验通过调仓库addRepair
function handleSubmit() {
  formRef.value.validate((valid) => {        //应用表单formRe，拿到表单value，触发验证validate
    if (!valid) return             // 整个表单没填完整，返回
    store.addRepair({ ...form })
    ElMessage.success('报修提交成功')
    dialogVisible.value = false          // 关闭弹窗
  })
}
</script>
