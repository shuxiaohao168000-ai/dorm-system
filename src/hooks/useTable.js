import { ref, computed, watch, reactive } from 'vue'

/* ===== useTable：通用列表 Hook =====
 * 把「关键字搜索 + 分页」这套每个列表页都要写的重复逻辑抽成 Hook，
 * 列表页只需传入「源数据」即可获得分页后的数据，避免复制粘贴。
 * 面试讲：用组合式函数（Composable）做逻辑复用，比 mixin 更清晰、类型友好。
 *
 * 注意：返回用 reactive 包裹，这样模板里 table.page / table.pagedList 会被自动
 * 解包（普通对象嵌套的 ref 在模板里不会自动解包，会导致 el-table 拿到 Ref 而非数组）。
 * 同时 reactive 也保证 v-model:page / v-model:page-size 能正确回写。
 */
export function useTable(source) {
  const page = ref(1)
  const pageSize = ref(10)
  const keyword = ref('')

  // 关键字过滤：在源数据上做字符串包含匹配（默认按所有字段）
  const filtered = computed(() => {
    const k = keyword.value.trim().toLowerCase()
    if (!k) return source.value
    return source.value.filter((item) => JSON.stringify(item).toLowerCase().includes(k))
  })

  const total = computed(() => filtered.value.length)

  // 当前页数据（前端切片）
  const pagedList = computed(() => {
    const start = (page.value - 1) * pageSize.value
    return filtered.value.slice(start, start + pageSize.value)
  })

  // 搜索 / 重置后回到第一页
  function handleSearch() {
    page.value = 1
  }
  function handleReset() {
    keyword.value = ''
    page.value = 1
  }

  // 源数据变化（如新增 / 删除后）时，防止页码越界
  watch(source, () => {
    const maxPage = Math.max(1, Math.ceil(total.value / pageSize.value))
    if (page.value > maxPage) page.value = maxPage
  })

  return reactive({
    page,
    pageSize,
    keyword,
    total,
    pagedList,
    handleSearch,
    handleReset,
  })
}
