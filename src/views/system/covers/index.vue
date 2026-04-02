<template>
  <div class="covers-page">
    <el-card class="search-card">
      <el-form :model="searchForm" inline>
        <el-form-item label="封面名称">
          <el-input v-model="searchForm.search" placeholder="请输入封面名称" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="全部" value="all" />
            <el-option label="启用" value="active" />
            <el-option label="停用" value="disabled" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>搜索
          </el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>封面管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>新增封面
          </el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="tableData" stripe>
        <el-table-column type="index" label="序号" width="60" />
        <el-table-column label="封面预览" width="180">
          <template #default="{ row }">
            <el-image
              :src="row.url"
              :preview-src-list="[row.url]"
              fit="cover"
              style="width: 120px; height: 60px; border-radius: 4px;"
            />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="封面名称" min-width="150" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="sortOrder" label="排序" width="80" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'">
              {{ row.status === 'active' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link :type="row.status === 'active' ? 'warning' : 'success'" @click="handleToggleStatus(row)">
              {{ row.status === 'active' ? '停用' : '启用' }}
            </el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <CoverDialog
      v-model="dialogVisible"
      :data="currentCover"
      @success="fetchData"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { coverApi } from '@/api'
import type { Cover } from '@/api'
import CoverDialog from './components/CoverDialog.vue'

const loading = ref(false)
const tableData = ref<Cover[]>([])
const dialogVisible = ref(false)
const currentCover = ref<Partial<Cover> | undefined>(undefined)

const searchForm = reactive({
  search: '',
  status: 'all' as 'all' | 'active' | 'disabled'
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const formatDate = (date: string) => {
  return new Date(date).toLocaleString('zh-CN')
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      limit: pagination.limit
    }
    // 只在有搜索条件时才添加参数
    if (searchForm.status && searchForm.status !== 'all') {
      params.status = searchForm.status
    }
    if (searchForm.search) {
      params.search = searchForm.search
    }
    const res = await coverApi.getList(params)
    tableData.value = res.data
    pagination.total = res.pagination.total
  } catch (error) {
    console.error('Fetch covers error:', error)
    ElMessage.error('获取封面列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchData()
}

const handleReset = () => {
  searchForm.search = ''
  searchForm.status = 'all'
  pagination.page = 1
  fetchData()
}

const handleAdd = () => {
  currentCover.value = undefined
  dialogVisible.value = true
}

const handleEdit = (row: Cover) => {
  currentCover.value = { ...row }
  dialogVisible.value = true
}

const handleToggleStatus = async (row: Cover) => {
  const newStatus = row.status === 'active' ? 'disabled' : 'active'
  const actionText = newStatus === 'active' ? '启用' : '停用'
  
  try {
    await ElMessageBox.confirm(
      `确定要${actionText}封面"${row.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await coverApi.update(row.id, { status: newStatus })
    ElMessage.success(`${actionText}成功`)
    fetchData()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('Toggle status error:', error)
      ElMessage.error(`${actionText}失败`)
    }
  }
}

const handleDelete = async (row: Cover) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除封面"${row.name}"吗？删除后不可恢复！`,
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    await coverApi.delete(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('Delete cover error:', error)
      ElMessage.error('删除失败')
    }
  }
}

const handleSizeChange = (val: number) => {
  pagination.limit = val
  pagination.page = 1
  fetchData()
}

const handlePageChange = (val: number) => {
  pagination.page = val
  fetchData()
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped lang="scss">
.covers-page {
  .search-card {
    margin-bottom: 20px;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .pagination {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
