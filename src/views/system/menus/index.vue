<template>
  <div class="menus-page">
    <div class="page-header">
      <h2 class="page-title">菜单管理</h2>
      <div class="page-actions">
        <el-tooltip content="刷新数据" placement="top">
          <el-button @click="fetchMenus">
            <el-icon><Refresh /></el-icon>
          </el-button>
        </el-tooltip>
        <el-button type="primary" @click="handleCreate">
          <el-icon><Plus /></el-icon>
        </el-button>
      </div>
    </div>

    <el-card>
      <el-table
        v-loading="loading"
        :data="tableData"
        row-key="id"
        stripe
        default-expand-all
      >
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="path" label="路径" />
        <el-table-column prop="icon" label="图标" width="100">
          <template #default="{ row }">
            <el-icon v-if="row.icon">
              <component :is="row.icon" />
            </el-icon>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="target" label="打开方式" width="100">
          <template #default="{ row }">
            {{ row.target === '_blank' ? '新窗口' : '当前窗口' }}
          </template>
        </el-table-column>
        <el-table-column prop="isVisible" label="可见" width="80">
          <template #default="{ row }">
            <el-tag :type="row.isVisible ? 'success' : 'info'">
              {{ row.isVisible ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sortOrder" label="排序" width="80" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <MenuEditDialog
      v-model="dialogVisible"
      :is-edit="isEdit"
      :menu-data="currentMenu"
      :parent-menus="parentMenus"
      @success="fetchMenus"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { menuApi } from '@/api'
import type { Menu } from '@/api'
import MenuEditDialog from './MenuEditDialog.vue'

// State
const menus = ref<Menu[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const currentMenu = ref<Menu | null>(null)

// Computed
const tableData = computed(() => menus.value)

const parentMenus = computed(() => {
  return menus.value.filter(m => m.parentId === null)
})

// Methods
async function fetchMenus() {
  try {
    loading.value = true
    const response = await menuApi.getAll()
    if (response.success) {
      menus.value = response.data
    }
  } catch (error) {
    console.error('Failed to fetch menus:', error)
  } finally {
    loading.value = false
  }
}

function handleCreate() {
  isEdit.value = false
  currentMenu.value = null
  dialogVisible.value = true
}

function handleEdit(row: Menu) {
  isEdit.value = true
  currentMenu.value = row
  dialogVisible.value = true
}

function handleDelete(row: Menu) {
  if (row.children && row.children.length > 0) {
    ElMessage.warning('该菜单下有子菜单，无法删除')
    return
  }

  ElMessageBox.confirm(`确定要删除菜单 "${row.name}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const response = await menuApi.delete(row.id)
      if (response.success) {
        ElMessage.success('删除成功')
        fetchMenus()
      }
    } catch (error) {
      // Error handled by interceptor
    }
  })
}

onMounted(() => {
  fetchMenus()
})
</script>

<style scoped lang="scss">
.menus-page {
  // Page styles
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-actions {
  display: flex;
  gap: 10px;
}
</style>
