<template>
  <div class="ai-generate-button">
    <el-button
      type="primary"
      :icon="MagicStick"
      :loading="generating"
      :disabled="!keyword?.trim()"
      @click="handleGenerate"
    >
      {{ buttonText }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { MagicStick } from '@element-plus/icons-vue'
import { aiApi } from '@/api'
import type { AIConfig } from '@/api'

interface Props {
  keyword: string
  configId?: number | null
  buttonText?: string
}

const props = withDefaults(defineProps<Props>(), {
  configId: null,
  buttonText: 'AI生成'
})

const emit = defineEmits<{
  'update:keyword': [value: string]
  'update:configId': [value: number | null]
  generate: [content: string]
  use: [content: string]
}>()

const generating = ref(false)
const aiConfigs = ref<AIConfig[]>([])

const fetchAIConfigs = async () => {
  try {
    const res = await aiApi.getConfigs({ limit: 100 })
    if (res.success) {
      aiConfigs.value = res.data || []
      if (!props.configId) {
        const defaultConfig = aiConfigs.value.find(c => c.isDefault === '1')
        if (defaultConfig) {
          emit('update:configId', defaultConfig.id)
        }
      }
    }
  } catch (error) {
    console.error('获取AI配置失败:', error)
  }
}

const handleGenerate = async () => {
  if (!props.keyword?.trim()) {
    ElMessage.warning('请输入提示词')
    return
  }

  generating.value = true

  try {
    const res = await aiApi.generate({
      keyword: props.keyword.trim(),
      configId: props.configId || undefined
    })

    if (res.success) {
      const content = res.data?.content || ''
      emit('generate', content)
      emit('use', content)
      ElMessage.success('生成成功')
    } else {
      ElMessage.error(res.message || '生成失败')
    }
  } catch (error: any) {
    console.error('AI生成失败:', error)
    ElMessage.error(error?.response?.data?.message || 'AI生成失败')
  } finally {
    generating.value = false
  }
}

onMounted(() => {
  fetchAIConfigs()
})
</script>

<style scoped lang="scss">
.ai-generate-button {
  display: inline-block;
}
</style>
