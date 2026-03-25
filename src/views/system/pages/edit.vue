<template>
  <div class="page-edit">
    <div class="page-header">
      <h2 class="page-title">{{ isEdit ? '编辑页面' : '添加页面' }}</h2>
      <div class="page-actions">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </div>
    </div>

    <el-row :gutter="24">
      <el-col :span="16">
        <el-card>
          <template #header><span>页面信息</span></template>
          <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
            <el-form-item label="页面标题" prop="title">
              <el-input v-model="form.title" placeholder="如：关于我们" />
            </el-form-item>
            <el-form-item label="访问路径" prop="slug">
              <el-input v-model="form.slug" placeholder="如 about">
                <template #prepend>/</template>
              </el-input>
              <div class="form-tip">用户访问的URL路径，如：about</div>
            </el-form-item>
            <el-form-item label="文件路径" prop="componentPath">
              <el-input v-model="form.componentPath" placeholder="如 about.html">
                <template #prepend>/views/static/</template>
              </el-input>
              <div class="form-tip">HTML文件存放路径，如：about.html 或 pages/about.html</div>
            </el-form-item>
            <el-form-item label="页面内容" prop="content">
              <el-input
                v-model="form.content"
                type="textarea"
                :rows="10"
                placeholder="支持HTML格式"
              />
            </el-form-item>
            <el-form-item label="SEO标题" prop="metaTitle">
              <el-input v-model="form.metaTitle" placeholder="页面SEO标题，默认使用页面标题" />
            </el-form-item>
            <el-form-item label="SEO描述" prop="metaDescription">
              <el-input v-model="form.metaDescription" type="textarea" :rows="2" placeholder="页面SEO描述" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-radio-group v-model="form.status">
                <el-radio label="published">发布</el-radio>
                <el-radio label="draft">草稿</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card>
          <template #header><span>使用说明</span></template>
          <div class="help-content">
            <h4>页面管理流程</h4>
            <ol>
              <li>填写页面标题、访问路径、文件路径</li>
              <li>编辑页面内容（支持HTML）</li>
              <li>设置SEO信息（可选）</li>
              <li>保存并发布</li>
              <li>前台通过 /page/{slug} 访问</li>
            </ol>
            <h4>字段说明</h4>
            <ul>
              <li><strong>访问路径</strong>：用户URL，如 about</li>
              <li><strong>文件路径</strong>：HTML文件路径，如 about.html</li>
              <li><strong>页面内容</strong>：支持HTML格式</li>
            </ul>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { pageApi } from '@/api'
import type { Page } from '@/api'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const form = ref<Partial<Page>>({
  title: '',
  slug: '',
  componentPath: '',
  content: '',
  metaTitle: '',
  metaDescription: '',
  status: 'draft'
})
const rules = {
  title: [{ required: true, message: '请输入页面标题', trigger: 'blur' }],
  slug: [
    { required: true, message: '请输入访问路径', trigger: 'blur' },
    { pattern: /^[a-z0-9-]+$/, message: '只能包含小写字母、数字和连字符', trigger: 'blur' }
  ],
  componentPath: [
    { required: true, message: '请输入文件路径', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9/_-]+\.html?$/, message: '需以.html结尾，如 about.html', trigger: 'blur' }
  ],
  content: [{ required: true, message: '请输入页面内容', trigger: 'blur' }],
}
const saving = ref(false)
const isEdit = computed(() => !!route.params.id)

async function fetchPage() {
  const id = Number(route.params.id)
  if (!id) return
  const response = await pageApi.getById(id)
  if (response.success) {
    const { title, slug, componentPath, content, metaTitle, metaDescription, status } = response.data
    form.value = { title, slug, componentPath, content, metaTitle, metaDescription, status }
  }
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  let response
  if (isEdit.value) {
    response = await pageApi.update(Number(route.params.id), form.value).finally(() => saving.value = false)
  } else {
    response = await pageApi.create(form.value).finally(() => saving.value = false)
  }
  if (response.success) {
    ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
    router.push('/system/pages')
  }
}

function handleCancel() {
  router.push('/system/pages')
}

onMounted(() => {
  if (isEdit.value) fetchPage()
})
</script>

<style scoped lang="scss">
.page-edit {
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
  }

  .page-title {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
  }

  .page-actions {
    display: flex;
    gap: 12px;
  }

  .form-tip {
    font-size: 0.85em;
    color: #909399;
    margin-top: 4px;
  }

  .help-content {
    font-size: 0.9rem;
    color: #606266;

    h4 {
      margin: 16px 0 8px;
      color: #303133;
    }

    ol,
    ul {
      margin: 0;
      padding-left: 20px;
    }

    li {
      margin: 6px 0;
      line-height: 1.6;
    }

    strong {
      color: #409eff;
    }
  }
}
</style>
