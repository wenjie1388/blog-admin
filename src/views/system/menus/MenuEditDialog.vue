<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑菜单' : '创建菜单'"
    width="500px"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="100px"
    >
      <el-form-item label="名称" prop="name">
        <el-input v-model="form.name" placeholder="菜单名称" />
      </el-form-item>
      <el-form-item label="路径" prop="path">
        <el-input v-model="form.path" placeholder="如：/articles" />
      </el-form-item>
      <el-form-item label="父菜单" prop="parentId">
        <el-select v-model="form.parentId" placeholder="选择父菜单（可选）" clearable style="width: 100%">
          <el-option label="无" :value="null" />
          <el-option
            v-for="menu in parentMenus"
            :key="menu.id"
            :label="menu.name"
            :value="menu.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="图标" prop="icon">
        <el-input v-model="form.icon" placeholder="Element Plus图标名称" />
      </el-form-item>
      <el-form-item label="打开方式" prop="target">
        <el-radio-group v-model="form.target">
          <el-radio label="_self">当前窗口</el-radio>
          <el-radio label="_blank">新窗口</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="排序" prop="sortOrder">
        <el-input-number v-model="form.sortOrder" :min="0" />
      </el-form-item>
      <el-form-item label="可见" prop="isVisible">
        <el-switch v-model="form.isVisible" :active-value="1" :inactive-value="0" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { menuApi } from '@/api'
import type { Menu } from '@/api'

interface Props {
  modelValue: boolean
  isEdit: boolean
  menuData?: Menu | null
  parentMenus: Menu[]
}

const props = withDefaults(defineProps<Props>(), {
  menuData: null,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
}>()

const visible = ref(props.modelValue)
const submitting = ref(false)
const formRef = ref()

const form = ref<Partial<Menu>>({
  name: '',
  path: '',
  parentId: null,
  icon: '',
  target: '_self',
  sortOrder: 0,
  isVisible: 1,
})

const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  path: [{ required: true, message: '请输入路径', trigger: 'blur' }],
}

watch(() => props.modelValue, (val) => {
  visible.value = val
})

watch(visible, (val) => {
  emit('update:modelValue', val)
})

watch(() => props.menuData, (val) => {
  if (val) {
    form.value = {
      name: val.name,
      path: val.path,
      parentId: val.parentId,
      icon: val.icon || '',
      target: val.target,
      sortOrder: val.sortOrder,
      isVisible: val.isVisible,
    }
  } else {
    form.value = {
      name: '',
      path: '',
      parentId: null,
      icon: '',
      target: '_self',
      sortOrder: 0,
      isVisible: 1,
    }
  }
}, { immediate: true })

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  try {
    submitting.value = true

    if (props.isEdit && props.menuData?.id) {
      const response = await menuApi.update(props.menuData.id, form.value)
      if (response.success) {
        ElMessage.success('更新成功')
        visible.value = false
        emit('success')
      }
    } else {
      const response = await menuApi.create(form.value)
      if (response.success) {
        ElMessage.success('创建成功')
        visible.value = false
        emit('success')
      }
    }
  } catch (error) {
    // Error handled by interceptor
  } finally {
    submitting.value = false
  }
}
</script>
