<template>
  <!-- 通用分页组件：对 el-pagination 的二次封装，统一项目分页交互 -->
  <div class="my-pagination">
    <el-pagination
      :current-page="page"
      :page-size="pageSize"
      :total="total"
      :page-sizes="pageSizes"
      layout="total, sizes, prev, pager, next, jumper"
      background
      @update:current-page="(v) => emit('update:page', v)"
      @update:page-size="(v) => emit('update:pageSize', v)"
    />
  </div>
</template>

<script setup>
// 用 v-model:page / v-model:page-size 与父级双向绑定
defineProps({
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 10 },
  total: { type: Number, default: 0 },
  pageSizes: { type: Array, default: () => [5, 10, 20, 50] },
})
const emit = defineEmits(['update:page', 'update:pageSize'])
</script>

<style scoped>
.my-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
