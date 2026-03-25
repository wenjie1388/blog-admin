<template>
  <el-dialog v-model="visible" :title="title" width="600px" @closed="handleClosed">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="AI提供商" prop="provider">
        <el-select v-model="form.provider" placeholder="请选择AI提供商" style="width: 100%" @change="handleProviderChange">
          <el-option
            v-for="item in providers"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="配置名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入配置名称，如：OpenAI GPT-4" />
      </el-form-item>

      <el-form-item label="API密钥" prop="apiKey">
        <el-input
          v-model="form.apiKey"
          type="password"
          show-password
          placeholder="请输入API密钥"
        />
        <div class="form-tip">您的API密钥将被安全存储，编辑时显示为 ********</div>
      </el-form-item>

      <el-form-item label="API地址" prop="apiUrl">
        <el-input v-model="form.apiUrl" placeholder="请输入API地址">
          <template #append>
            <el-button @click="resetApiUrl">重置</el-button>
          </template>
        </el-input>
      </el-form-item>

      <el-form-item label="模型" prop="model">
        <el-input v-model="form.model" placeholder="请输入模型名称，如：gpt-4" />
      </el-form-item>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="温度" prop="temperature">
            <el-slider v-model="form.temperature" :min="0" :max="2" :step="0.1" show-input />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="最大Token" prop="maxTokens">
            <el-input-number v-model="form.maxTokens" :min="1" :max="8192" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="超时时间" prop="timeout">
        <el-input-number v-model="form.timeout" :min="5" :max="300" style="width: 100%">
          <template #append>秒</template>
        </el-input-number>
      </el-form-item>

      <el-form-item label="设为默认" prop="isDefault">
        <el-switch
          v-model="form.isDefault"
          active-value="1"
          inactive-value="0"
        />
      </el-form-item>

      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio label="1">启用</el-radio>
          <el-radio label="0">停用</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" type="textarea" rows="3" placeholder="请输入备注" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { aiApi } from '@/api/modules/system/ai'
import type { AIConfig, AIProvider } from '@/api/modules/system/ai'

interface Props {
  modelValue: boolean
  data?: AIConfig
  providers: AIProvider[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  success: []
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const isEdit = computed(() => !!props.data?.id)
const title = computed(() => (isEdit.value ? '编辑AI配置' : '新增AI配置'))

const formRef = ref<FormInstance>()
const submitting = ref(false)

const form = reactive({
  id: 0,
  provider: '',
  name: '',
  apiKey: '',
  apiUrl: '',
  model: '',
  temperature: 0.7,
  maxTokens: 2048,
  timeout: 30,
  isDefault: '0',
  status: '1',
  remark: '',
})

const rules: FormRules = {
  provider: [{ required: true, message: '请选择AI提供商', trigger: 'change' }],
  name: [{ required: true, message: '请输入配置名称', trigger: 'blur' }],
  apiKey: [{ required: true, message: '请输入API密钥', trigger: 'blur' }],
}

// 获取默认API地址
const getDefaultApiUrl = (provider: string) => {
  const item = props.providers.find(p => p.value === provider)
  return item?.defaultUrl || ''
}

// 监听提供商变化，自动填充默认API地址
const handleProviderChange = (val: string) => {
  if (!isEdit.value && val) {
    form.apiUrl = getDefaultApiUrl(val)
    // 自动填充默认模型
    const defaultModels: Record<string, string> = {
      openai: 'gpt-4',
      anthropic: 'claude-3-haiku-20240307',
      deepseek: 'deepseek-chat',
      qwen: 'qwen-turbo',
      baidu: 'ernie-bot'
    }
    if (!form.model && defaultModels[val]) {
      form.model = defaultModels[val]
    }
  }
}

// 重置API地址
const resetApiUrl = () => {
  form.apiUrl = getDefaultApiUrl(form.provider)
}

// 监听 data 变化，初始化表单
watch(
  () => props.data,
  (val) => {
    if (val) {
      form.id = val.id
      form.provider = val.provider
      form.name = val.name
      form.apiKey = val.apiKeyMasked || ''
      form.apiUrl = val.apiUrl || ''
      form.model = val.model || ''
      form.temperature = val.temperature ?? 0.7
      form.maxTokens = val.maxTokens ?? 2048
      form.timeout = val.timeout ?? 30
      form.isDefault = val.isDefault
      form.status = val.status
      form.remark = val.remark || ''
    } else {
      resetForm()
    }
  },
  { immediate: true }
)

function resetForm() {
  form.id = 0
  form.provider = ''
  form.name = ''
  form.apiKey = ''
  form.apiUrl = ''
  form.model = ''
  form.temperature = 0.7
  form.maxTokens = 2048
  form.timeout = 30
  form.isDefault = '0'
  form.status = '1'
  form.remark = ''
}

function handleClosed() {
  resetForm()
  formRef.value?.resetFields()
}

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  submitting.value = true
  try {
    const submitData = {
      provider: form.provider,
      name: form.name,
      apiKey: form.apiKey,
      apiUrl: form.apiUrl || undefined,
      model: form.model || undefined,
      temperature: form.temperature,
      maxTokens: form.maxTokens,
      timeout: form.timeout,
      isDefault: form.isDefault,
      status: form.status,
      remark: form.remark || undefined,
    }

    if (isEdit.value) {
      await aiApi.updateConfig(form.id, submitData)
      ElMessage.success('更新成功')
    } else {
      await aiApi.createConfig(submitData)
      ElMessage.success('创建成功')
    }
    visible.value = false
    emit('success')
  } catch (error) {
    console.error('提交失败:', error)
    ElMessage.error('提交失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>
