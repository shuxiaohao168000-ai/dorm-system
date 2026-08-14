<template>
  <!-- 宿舍管理页：宿舍列表的增删改查（面试重点） -->
  <div class="dorm-manage">

    <el-card shadow="hover"> <!-- 搜索栏 + 新增按钮 -->
      <el-row :gutter="16" align="middle">
        <el-col :span="6">
          <!-- v-model 双向绑定搜索框内容 -->
          <el-input v-model="searchText" placeholder="搜索房间号" clearable prefix-icon="Search" />
        </el-col>
        <el-col :span="4">
          <!-- 楼栋筛选下拉框 -->
          <el-select v-model="searchBuilding" placeholder="筛选楼栋" clearable>
            <el-option v-for="b in buildingOptions" :key="b" :label="b" :value="b" />
          </el-select>
        </el-col>
        <el-col :span="14" style="text-align: right">
          <!-- 点击打开新增弹窗 -->
          <el-button type="primary" @click="openDialog('add')">+ 新增宿舍</el-button>
          <!-- 重置数据：恢复默认的6间宿舍（调用仓库全局方法） -->
          <el-button type="danger" plain @click="handleReset">重置数据</el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 宿舍表格：:data 绑定过滤后的数据 -->
    <el-card shadow="hover" style="margin-top: 16px">
      <el-table :data="filteredRooms" stripe border style="width: 100%">
        <el-table-column prop="building" label="楼栋" width="100" />
        <el-table-column prop="roomNo" label="房间号" width="100" />
        <!-- 床位使用：用插槽自定义显示 "已住/总床位" -->
        <el-table-column label="床位使用" width="120">
          <template #default="{ row }">
            <span>{{ row.occupiedBeds }} / {{ row.totalBeds }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="leader" label="宿舍长" width="100" />
        <!-- 卫生评分：根据分数显示不同颜色的标签（90绿/75黄/其他红） -->
        <el-table-column label="卫生评分" width="120">
          <template #default="{ row }">
            <el-tag :type="row.hygieneScore >= 90 ? 'success' : row.hygieneScore >= 75 ? 'warning' : 'danger'">
              {{ row.hygieneScore }}分
            </el-tag>
          </template>
        </el-table-column>
        <!-- 入住学生：数组用 join 拼成字符串显示 -->
        <el-table-column label="入住学生">
          <template #default="{ row }">
            <span v-if="row.students.length">{{ row.students.join('、') }}</span>
            <span v-else style="color: #999">暂无入住</span>
          </template>
        </el-table-column>
        <!-- 操作列：编辑/删除按钮 -->
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" @click="openDialog('edit', row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑弹窗：同一个弹窗，add和edit两种模式 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogType === 'add' ? '新增宿舍' : '编辑宿舍'"
      width="500px"
    >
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
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue' // 组合式API三件套
import { useDormStore } from '../stores/dorm'        // 引入数据仓库
import { ElMessage, ElMessageBox } from 'element-plus' // 消息提示+确认框

const store = useDormStore()  // 获取仓库实例（store.rooms等都在里面）

// ===== 搜索筛选 =====
const searchText = ref('')        // 搜索关键词 < 搜索房间号>
const searchBuilding = ref('')    // 楼栋筛选值  < 筛选楼栋>

// 楼栋选项：从数据里去重得出（[1号楼,2号楼,3号楼]）
const buildingOptions = computed(() => {
  return [...new Set(store.rooms.map(r => r.building))]
})

// 过滤后的宿舍列表：同时满足 房间号匹配 + 楼栋匹配
const filteredRooms = computed(() => {      // filteredRooms = 过滤后的宿舍列表（从全部房间里挑出来的）
  return store.rooms.filter(r => {        // 仓库里全部宿舍 ，留下符合条件的
    const matchRoom = !searchText.value || r.roomNo.includes(searchText.value)   //房间号正确或者没有房间号

    const matchBuilding = !searchBuilding.value || r.building === searchBuilding.value  //筛选楼层正确或者没有筛选楼层

    return matchRoom && matchBuilding   //同时满足楼层和房间号
    
  })
})

// ===== 弹窗表单 （点 新增宿舍/编辑）=====
const dialogVisible = ref(false)  // 弹窗开/关（点"新增"按钮）
const dialogType = ref('add')     // 当前模式：add新增模式 / edit编辑模式
const editingId = ref(null)       // 编辑时记住是哪条记录
const formRef = ref(null)           //表单组件引用

// 表单数据（reactive对象）
const form = reactive({
  building: '',
  roomNo: '',
  totalBeds: 4,
  occupiedBeds: 0,
  leader: '',
  hygieneScore: 80,
})

// 校验规则
const rules = {
  building: [{ required: true, message: '请输入楼栋', trigger: 'blur' }],
  roomNo: [{ required: true, message: '请输入房间号', trigger: 'blur' }],
  totalBeds: [{ required: true, message: '请输入总床位数', trigger: 'change' }],
}

// 打开弹窗：add模式清空表单，edit模式把该行数据填进表单
function openDialog(type, row) {
  dialogType.value = type
  dialogVisible.value = true
  if (type === 'edit' && row) {
    editingId.value = row.id
    Object.assign(form, {   // Object.assign = 把row的数据复制到form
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

// 提交：校验通过后，按模式调仓库的 新增 或 编辑 方法
function handleSubmit() {          //按模式" = 看是 add 还是 edit。
  formRef.value.validate((valid) => {
    if (!valid) return               //  ↑ 不通过```
    if (dialogType.value === 'add') {
      store.addRoom({ ...form })       // 调仓库的addRoom
      ElMessage.success('新增成功')
    } else {
      store.updateRoom(editingId.value, { ...form })  // 调仓库的updateRoom
      ElMessage.success('编辑成功')
    }
    dialogVisible.value = false                //关闭弹窗（
  })
}

// 删除：先弹确认框，确认后调仓库的deleteRoom
function handleDelete(row) {
  ElMessageBox.confirm(`确定删除 ${row.building} ${row.roomNo} 吗？`, '删除确认', {
    type: 'warning',
  }).then(() => {
    store.deleteRoom(row.id)    // 删掉这一间（按 id） 
    ElMessage.success('删除成功')
  }).catch(() => {})   // 用户点取消就不删
}

// 重置数据：确认后调用仓库全局的resetData（恢复默认6间宿舍+3条报修）
function handleReset() {
  ElMessageBox.confirm('确定重置所有数据吗？将恢复到初始的6间宿舍和3条报修。', '重置确认', {
    type: 'warning',
  }).then(() => {
    store.resetData()   // 调仓库的全局方法
    ElMessage.success('数据已重置')
  }).catch(() => {})
}
</script>
