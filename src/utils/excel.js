import * as XLSX from 'xlsx'

/* ===== Excel 工具：导出宿舍名单 + 解析学生导入名单 =====
 * 依赖 sheetjs（xlsx）。导出用 json_to_sheet，导入用 FileReader + sheet_to_json。
 */

// 导出：把宿舍列表写成 Excel 并触发下载
export function exportRooms(rooms) {
  const rows = rooms.map((r) => ({
    楼栋: r.building,
    房间号: r.roomNo,
    总床位: r.totalBeds,
    已住床位: r.occupiedBeds,
    宿舍长: r.leader,
    卫生评分: r.hygieneScore,
    入住学生: (r.students || []).join('、'),
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '宿舍名单')
  XLSX.writeFile(wb, `宿舍名单_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// 解析：把上传的 Excel 读成 JSON 数组（Promise 化，方便 async/await）
export function parseStudentExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        resolve(XLSX.utils.sheet_to_json(ws))
      } catch (err) {
        reject(err)
      }
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(file)
  })
}
