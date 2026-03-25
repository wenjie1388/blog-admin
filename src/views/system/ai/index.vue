<template>
  <div class="ai-config-page">
    <el-card class="search-card">
      <el-form :model="searchForm" inline>
        <el-form-item label="配置名称">
          <el-input v-model="searchForm.keyword" placeholder="请输入配置名称" clearable />
        </el-form-item>
        <el-form-item label="AI提供商">
          <el-select v-model="searchForm.provider" placeholder="请选择提供商" clearable style="width: 150px">
            <el-option
              v-for="item in providerOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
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
          <span>AI配置列表</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>新增配置
          </el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="tableData" stripe>
        <el-table-column prop="name" label="配置名称" min-width="150" />
        <el-table-column prop="provider" label="AI提供商" width="150">
          <template #default="{ row }">
            <el-tag :type="getProviderType(row.provider)">
              {{ getProviderLabel(row.provider) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="model" label="模型" min-width="150" show-overflow-tooltip />
        <el-table-column prop="isDefault" label="默认" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.isDefault === '1'" type="success">是</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === '1' ? 'success' : 'danger'">
              {{ row.status === '1' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="apiKeyMasked" label="API密钥" min-width="120" show-overflow-tooltip />
        <el-table-column prop="updatedAt" label="更新时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.updatedAt) }}
          </template>
        </el-table-column>
        <el-table-column label="测试结果" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.lastTestStatus === 'success'" type="success">成功</el-tag>
            <el-tag v-else-if="row.lastTestStatus === 'failed'" type="danger">失败</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :loading="testingId === row.id" @click="handleTest(row)">测试</el-button>
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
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

    <!-- AI配置新增/编辑弹窗 -->
    <AIConfigDialog
      v-model="dialogVisible"
      :data="currentConfig"
      :providers="providerOptions"
      @success="fetchData"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus } from '@element-plus/icons-vue'
import { aiApi } from '@/api/modules/system/ai'
import type { AIConfig, AIProvider } from '@/api/modules/system/ai'
import AIConfigDialog from './components/AIConfigDialog.vue'

// 搜索表单
const searchForm = reactive({
  keyword: '',
  provider: ''
})

// 表格数据
const loading = ref(false)
const tableData = ref<AIConfig[]>([])
const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

// 提供商选项
const providerOptions = ref<AIProvider[]>([])

// 弹窗控制
const dialogVisible = ref(false)
const currentConfig = ref<AIConfig | undefined>(undefined)

// 测试按钮 loading 状态
const testingId = ref<number | null>(null)

// 获取提供商标签
const getProviderLabel = (provider: string) => {
  const item = providerOptions.value.find((p: AIProvider) => p.value === provider)
  return item?.label || provider
}

// 获取提供商标签类型
const getProviderType = (provider: string) => {
  const typeMap: Record<string, string> = {
    openai: 'success',
    anthropic: 'warning',
    deepseek: 'primary',
    qwen: 'danger',
    baidu: 'info',
    custom: ''
  }
  return typeMap[provider] || ''
}

// 格式化日期
const formatDate = (date: string) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

// 获取提供商列表
const fetchProviders = async () => {
  try {
    const res = await aiApi.getProviders()
    providerOptions.value = res.data || []
  } catch (error) {
    console.error('获取AI提供商列表失败:', error)
  }
}

// 获取数据
const fetchData = async () => {
  loading.value = true
  try {
    const res = await aiApi.getConfigs({
      page: pagination.page,
      limit: pagination.limit,
      keyword: searchForm.keyword || undefined,
      provider: searchForm.provider || undefined
    })
    if (res.success) {
      tableData.value = res.data || []
      pagination.total = res.pagination?.total || 0
    }
  } catch (error) {
    console.error('获取AI配置列表失败:', error)
    ElMessage.error('获取AI配置列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  fetchData()
}

// 重置
const handleReset = () => {
  searchForm.keyword = ''
  searchForm.provider = ''
  pagination.page = 1
  fetchData()
}

// 分页大小变化
const handleSizeChange = (val: number) => {
  pagination.limit = val
  pagination.page = 1
  fetchData()
}

// 页码变化
const handlePageChange = (val: number) => {
  pagination.page = val
  fetchData()
}

// 新增
const handleAdd = () => {
  currentConfig.value = undefined
  dialogVisible.value = true
}

// 编辑
const handleEdit = (row: AIConfig) => {
  currentConfig.value = row
  dialogVisible.value = true
}

// 删除
const handleDelete = async (row: AIConfig) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除配置 "${row.name}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await aiApi.deleteConfig(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 测试连接
const handleTest = async (row: AIConfig) => {
  testingId.value = row.id
  try {
    const res = await aiApi.testConfig(row.id)
    if (res.success) ElMessage.success(res.data?.message )
  } catch (error: any) {
    console.error('连接测试异常:', error)
    ElMessage.error( '连接测试异常:' + error )
  } finally {
    testingId.value = null
  }
}

onMounted(() => {
  fetchProviders()
  fetchData()
})
</script>

<style scoped lang="scss">
.ai-config-page {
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
