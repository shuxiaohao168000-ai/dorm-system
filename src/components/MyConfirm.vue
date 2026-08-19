<template>
  <!-- 通用确认弹窗：封装 el-dialog，删除 / 重置等危险操作统一走它 -->
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="420px"
    @update:model-value="(v) => emit('update:modelValue', v)"
    @close="onCancel"
  >
    <p class="confirm-msg">
      <el-icon class="warn"><WarningFilled /></el-icon>
      <span>{{ message }}</span>
    </p>
    <template #footer>
      <el-button @click="onCancel">取消</el-button>
      <el-button type="primary" :loading="loading" @click="emit('confirm')">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { WarningFilled } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '提示' },
  message: { type: String, default: '' },
  loading: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

function onCancel() {
  emit('cancel')
  emit('update:modelValue', false)
}
</script>

<style scoped>
.confirm-msg {
  display: flex;
  align-items: center;
  gap: 8px;
  line-height: 1.6;
}
.warn {
  color: #e6a23c;
  font-size: 18px;
}
</style>
