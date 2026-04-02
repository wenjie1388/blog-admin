<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑封面' : '新增封面'"
    width="600px"
    :close-on-click-modal="false"
    destroy-on-close
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="100px"
    >
      <el-form-item label="封面名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入封面名称" />
      </el-form-item>

      <el-form-item label="封面图片" prop="url">
        <div class="cover-upload">
          <el-upload
            class="cover-uploader"
            :action="uploadAction"
            :headers="uploadHeaders"
            :show-file-list="false"
            :on-success="handleUploadSuccess"
            :before-upload="beforeUpload"
          >
            <img v-if="formData.url" :src="formData.url" class="cover-preview" />
            <div v-else class="cover-upload-placeholder">
              <el-icon class="cover-upload-icon"><Plus /></el-icon>
              <span class="cover-upload-text">上传封面</span>
            </div>
          </el-upload>
          <div class="cover-input-wrapper">
            <el-input
              v-model="formData.url"
              placeholder="或输入图片URL"
              clearable
            />
          </div>
        </div>
      </el-form-item>

      <el-form-item label="描述">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入封面描述"
        />
      </el-form-item>

      <el-form-item label="排序">
        <el-input-number v-model="formData.sortOrder" :min="0" :max="999" />
      </el-form-item>

      <el-form-item label="状态">
        <el-radio-group v-model="formData.status">
          <el-radio value="active">启用</el-radio>
          <el-radio value="disabled">停用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { coverApi } from '@/api'
import type { Cover } from '@/api'

const props = defineProps<{
  modelValue: boolean
  data?: Partial<Cover>
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const isEdit = computed(() => !!props.data?.id)

const formRef = ref<FormInstance>()
const submitting = ref(false)

const uploadAction = '/api/upload/image'
const uploadHeaders = {
  Authorization: `Bearer ${localStorage.getItem('admin_token')}`,
}

const formData = ref({
  name: '',
  url: '',
  description: '',
  sortOrder: 0,
  status: 'active' as 'active' | 'disabled'
})

const rules: FormRules = {
  name: [
    { required: true, message: '请输入封面名称', trigger: 'blur' },
    { max: 100, message: '封面名称不能超过100个字符', trigger: 'blur' }
  ],
  url: [
    { required: true, message: '请上传封面图片或输入URL', trigger: 'blur' }
  ]
}

// 监听弹窗打开，初始化表单数据
watch(() => props.modelValue, (val) => {
  if (val) {
    if (props.data) {
      formData.value = {
        name: props.data.name || '',
        url: props.data.url || '',
        description: props.data.description || '',
        sortOrder: props.data.sortOrder ?? 0,
        status: props.data.status || 'active'
      }
    } else {
      formData.value = {
        name: '',
        url: '',
        description: '',
        sortOrder: 0,
        status: 'active'
      }
    }
  }
})

function handleUploadSuccess(response: any) {
  if (response.success) {
    formData.value.url = response.data.url
    ElMessage.success('上传成功')
  } else {
    ElMessage.error(response.message || '上传失败')
  }
}

function beforeUpload(file: File) {
  const isImage = file.type.startsWith('image/')
  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  const isLt2M = file.size / 1024 / 1024 < 2
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过2MB')
    return false
  }
  return true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  submitting.value = true
  try {
    if (isEdit.value && props.data?.id) {
      await coverApi.update(props.data.id, formData.value)
      ElMessage.success('更新成功')
    } else {
      await coverApi.create(formData.value)
      ElMessage.success('创建成功')
    }
    emit('success')
    handleClose()
  } catch (error) {
    console.error('Submit cover error:', error)
    ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
  } finally {
    submitting.value = false
  }
}

function handleClose() {
  formRef.value?.resetFields()
  visible.value = false
}
</script>

<style scoped lang="scss">
.cover-upload {
  .cover-uploader {
    :deep(.el-upload) {
      border: 1px dashed #dcdfe6;
      border-radius: 6px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: border-color 0.3s;
      width: 200px;
      height: 120px;
      display: flex;
      align-items: center;
      justify-content: center;

      &:hover {
        border-color: #409eff;
      }
    }
  }

  .cover-preview {
    width: 200px;
    height: 120px;
    object-fit: cover;
    display: block;
  }

  .cover-upload-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #8c939d;

    .cover-upload-icon {
      font-size: 28px;
      margin-bottom: 8px;
    }

    .cover-upload-text {
      font-size: 14px;
    }
  }

  .cover-input-wrapper {
    margin-top: 12px;
    width: 100%;
  }
}
</style>
