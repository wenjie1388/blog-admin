<template>
  <div class="gantt-page">
  
    <!-- 甘特图容器 -->
    <div class="gantt-container" :class="{ 'grid-resizing': isGridResizing }">
      <div ref="ganttContainer" class="gantt-chart"></div>
    </div>

    <!-- 编辑任务对话框 -->
    <el-dialog v-model="showEditDialog" title="编辑任务" width="800px">
      <el-form :model="editTask" label-width="100px">
        <el-form-item label="任务名称">
          <el-input v-model="editTask.text" placeholder="请输入任务名称" />
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="开始时间">
              <el-date-picker v-model="editTask.start_date" type="date" placeholder="选择开始时间" style="width: 100%"
                @change="calculateDurationForEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="完成时间">
              <el-date-picker v-model="editTask.end_date" type="date" placeholder="选择完成时间" style="width: 100%"
                @change="calculateDurationForEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="工期(天)">
              <el-input-number v-model="editTask.duration" :min="1" :max="365" :step="1" style="width: 100%"
                @change="calculateEndDateForEdit" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="完成进度">
              <el-slider v-model="editTask.progress" :max="1" :step="0.1" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="任务类型">
              <el-select v-model="editTask.type" style="width: 100%">
                <el-option label="普通任务" value="task" />
                <el-option label="项目组" value="project" />
                <el-option label="里程碑" value="milestone" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="执行状态">
              <el-select v-model="editTask.status" style="width: 100%">
                <el-option label="未开始" value="not_started" />
                <el-option label="进行中" value="in_progress" />
                <el-option label="已完成" value="completed" />
                <el-option label="已暂停" value="on_hold" />
                <el-option label="已取消" value="cancelled" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="负责人">
              <el-input v-model="editTask.owner" placeholder="请输入负责人" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="相关方">
              <el-input v-model="editTask.stakeholder" placeholder="请输入相关方" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="父任务">
              <el-select v-model="editTask.parent" placeholder="选择父任务（可选）" style="width: 100%">
                <el-option label="无" :value="0" />
                <el-option v-for="task in tasks.filter(t => t.id !== editTask.id)" :key="task.id"
                  :label="task.id + ' - ' + task.text" :value="task.id" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="前置任务">
          <el-select v-model="editTask.predecessors" multiple placeholder="选择前置任务（可选）" style="width: 100%">
            <el-option v-for="task in availableTasksForPredecessors(editTask.id)" :key="task.id"
              :label="`${task.id} - ${task.text}`" :value="task.id" />
          </el-select>
          <div style="color: #909399; font-size: 12px; margin-top: 4px;">
            💡 选择前置任务后产生关联关系，调整任务时间会相互影响
          </div>
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="基线开始时间">
              <el-date-picker v-model="editTask.planned_start" type="date" placeholder="选择基线开始时间" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="基线完成时间">
              <el-date-picker v-model="editTask.planned_end" type="date" placeholder="选择基线完成时间" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <div style="color: #909399; font-size: 12px; margin-left: 100px; margin-top: -12px; margin-bottom: 12px;">
          💡 非特殊情况不要单独修改基线时间。可以使用【更多>设置基线】功能统一设置项目基线
        </div>
        <!-- 自定义列 -->
        <el-row :gutter="16" v-if="customColumns.length > 0">
          <el-col :span="12" v-for="column in customColumns" :key="column.name">
            <el-form-item :label="column.label">
              <el-input v-model="editTask[column.name]" :placeholder="`请输入${column.label}`" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="任务描述">
          <el-input v-model="editTask.description" type="textarea" :rows="3" placeholder="请输入任务描述" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="updateTask">更新任务</el-button>
      </template>
    </el-dialog>

    <!-- 添加自定义列对话框 -->
    <el-dialog v-model="showAddColumnDialog" title="添加自定义列" width="500px" :close-on-click-modal="false">
      <el-form :model="newColumnForm" label-width="100px">
        <el-form-item label="列名称" required>
          <el-input v-model="newColumnForm.name" placeholder="请输入列名称（英文，如：budget）" maxlength="50" />
          <div style="color: #909399; font-size: 12px; margin-top: 4px;">
            列名称用于数据存储，建议使用英文
          </div>
        </el-form-item>
        <el-form-item label="显示名称" required>
          <el-input v-model="newColumnForm.label" placeholder="请输入显示名称（如：预算）" maxlength="20" />
        </el-form-item>
        <el-form-item label="列宽度">
          <el-input-number v-model="newColumnForm.width" :min="50" :max="500" :step="10" />
        </el-form-item>
        <el-form-item label="对齐方式">
          <el-radio-group v-model="newColumnForm.align">
            <el-radio label="left">左对齐</el-radio>
            <el-radio label="center">居中</el-radio>
            <el-radio label="right">右对齐</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddColumnDialog = false">取消</el-button>
        <el-button type="primary" @click="addCustomColumn">确定</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch, computed } from 'vue'
import { gantt } from 'dhtmlx-gantt'
import dayjs from 'dayjs'
import Sortable from 'sortablejs'
import 'dayjs/locale/zh-cn'
import { ElMessage, ElMessageBox } from 'element-plus'

// 设置dayjs为中文
dayjs.locale('zh-cn')
import {
  loadGanttData,
  generateNewTaskId,
  getAllSuccessors,
  getAllPredecessors
} from '@/services/gantt/ganttDataService.js'
import { getItem, setItem } from '@/utils/gantt/storage.js' 

// 响应式数据
const ganttContainer = ref()
const currentTask = ref(null)  //当前选中的任务
const allColumnsContainer = ref()

const showEditDialog = ref(false) 

// 任务数据 - 从数据服务加载
const tasks = ref([])
const links = ref([])
const loading = ref(true)
const cascade = ref(true)  //级联

// 项目信息
const projectInfo = ref(null)
const currentProjectCode = ref('')
const urlParams = ref(null)

// 拖拽排序开关
const dragSortEnabled = ref(true)

// 基线显示开关
const baselineVisible = ref(true)

// 右键菜单状态
const contextMenuVisible = ref(false)
const contextMenuX = ref(0)
const contextMenuY = ref(0)

// Grid和Timeline分割线拖拽相关状态
const isGridResizing = ref(false)
const gridWidth = ref(1330) // 默认Grid宽度
const startGridX = ref(0)
const startGridWidth = ref(0)
const minGridWidth = 300 // 最小Grid宽度
const maxGridWidth = 1600 // 最大Grid宽度

// 从localStorage加载Grid宽度设置
const loadGridWidth = () => {
  try {
    const savedWidth = getItem('gantt_grid_width')
    if (savedWidth) {
      gridWidth.value = parseInt(savedWidth)
    }
  } catch (error) {
    console.error('加载Grid宽度设置失败:', error)
  }
}

// 保存Grid宽度设置到localStorage
const saveGridWidth = () => {
  try {
    if (gridWidth.value != null) {
      setItem('gantt_grid_width', String(gridWidth.value))
    }
  } catch (error) {
    console.error('保存Grid宽度设置失败:', error)
  }
}

// 开始拖拽调整Grid宽度
const startGridResize = (event) => {
  event.preventDefault()
  event.stopPropagation()

  isGridResizing.value = true
  startGridX.value = event.clientX
  startGridWidth.value = gridWidth.value

  // 添加全局事件监听
  document.addEventListener('mousemove', handleGridResize)
  document.addEventListener('mouseup', endGridResize)
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
}

// 处理Grid宽度调整
const handleGridResize = (event) => {
  if (!isGridResizing.value) return

  const deltaX = event.clientX - startGridX.value
  const newWidth = Math.max(minGridWidth, Math.min(maxGridWidth, startGridWidth.value + deltaX))

  gridWidth.value = newWidth

  // 立即更新甘特图Grid宽度
  updateGanttGridWidth()
}

// 结束Grid宽度调整
const endGridResize = () => {
  if (isGridResizing.value) {
    isGridResizing.value = false

    // 保存Grid宽度设置
    saveGridWidth()

    // 移除全局事件监听
    document.removeEventListener('mousemove', handleGridResize)
    document.removeEventListener('mouseup', endGridResize)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }
}

// 更新甘特图Grid宽度
const updateGanttGridWidth = () => {
  if (gantt && gantt.config) {
    gantt.config.grid_width = gridWidth.value

    // 更新布局配置
    gantt.config.layout = {
      css: "gantt_container",
      rows: [
        {
          cols: [
            { view: "grid", id: "grid", width: gridWidth.value, scrollY: "scrollVer" },
            {
              rows: [
                { view: "timeline", id: "timeline", scrollX: "scrollHor", scrollY: "scrollVer" },
                { view: "scrollbar", scroll: "x", id: "scrollHor" }
              ]
            },
            { view: "scrollbar", scroll: "y", id: "scrollVer" }
          ]
        }
      ]
    }

    // 重新渲染甘特图
    if (gantt.render) {
      gantt.render()
    }
  }
}

// 根据可见列调整Grid宽度
const adjustGridWidthByColumns = (visibleCols) => {
  if (!visibleCols || visibleCols.length === 0) {
    // 如果没有可见列，设置最小宽度
    gridWidth.value = minGridWidth
    updateGanttGridWidth()
    saveGridWidth()
    return
  }

  // 计算所有可见列的总宽度，使用原始allColumns定义中的宽度
  let totalWidth = 0
  visibleCols.forEach(col => {
    // 从原始allColumns定义中查找对应列的宽度
    const originalCol = allColumns.find(originalCol => originalCol.name === col.name)
    const colWidth = originalCol ? originalCol.width : (col.width || 100)
    totalWidth += colWidth
  })

  // 添加一些额外的padding和滚动条宽度
  const padding = 40 // 内边距和边框等
  const scrollbarWidth = 20 // 垂直滚动条宽度
  const calculatedWidth = totalWidth + padding + scrollbarWidth

  // 确保在最小和最大宽度范围内
  const newWidth = Math.max(minGridWidth, Math.min(maxGridWidth, calculatedWidth))

  // 只有当宽度变化足够大时才更新（避免频繁的微小调整）
  if (Math.abs(newWidth - gridWidth.value) > 10) {
    gridWidth.value = newWidth
    updateGanttGridWidth()
    saveGridWidth()
  }
}


// 添加Grid分割线拖拽手柄
const addGridResizeHandle = () => {
  nextTick(() => {
    try {
      // 移除旧的拖拽手柄
      const existingHandle = document.querySelector('.grid-resize-handle')
      if (existingHandle) {
        existingHandle.remove()
      }

      // 查找Grid容器
      const gridContainer = document.querySelector('.gantt_grid')
      if (!gridContainer) {
        return
      }

      // 创建拖拽手柄
      const handle = document.createElement('div')
      handle.className = 'grid-resize-handle'
      handle.title = '拖拽调整表格宽度'

      // 添加事件监听
      handle.addEventListener('mousedown', startGridResize)

      // 添加到Grid容器
      gridContainer.style.position = 'relative'
      gridContainer.appendChild(handle)
    } catch (error) {
      // 忽略错误
    }
  })
}

// 版本更新对话框显示状态
const showVersionUpdateDialog = ref(false)
const versionUpdateInfo = ref({
  localVersion: '',
  serverVersion: '',
  details: []
})


// 编辑任务表单数据
const editTask = ref({
  id: null,
  text: '',
  start_date: new Date(),
  end_date: new Date(new Date().getTime() + 3 * 24 * 60 * 60 * 1000), // 默认3天后
  duration: 3,
  progress: 0,
  type: 'task',
  parent: 0,
  status: 'not_started',
  owner: '',
  stakeholder: '',
  description: '',
  planned_start: '',
  planned_end: '',
  predecessors: []  // 前置任务列表
})


// 可显示的字段（默认值）
const defaultVisibleColumns = ['id', 'text', 'start_date', 'end_date', 'duration', 'status', 'progress', 'owner', 'stakeholder', 'predecessors', 'description']

// 可显示的字段（会从projectInfo中加载）
const visibleColumns = ref([...defaultVisibleColumns])

// 自定义列
const customColumns = ref([])

// 基础列（不可修改）
const allColumns = [
  {
    name: "id",
    label: "ID",
    width: 30,
  },
  {
    name: "text",
    label: "任务名称",
    width: 280,
    tree: true,
    editor: {
      type: "text",
      map_to: "text"
    },
    template: function (task) {
      // 根据任务类型添加 emoji
      const emojiMap = {
        'task': '📋',
        'project': '📁',
        'milestone': '🎯'
      }
      const emoji = emojiMap[task.type] || '📋'
      return emoji + ' ' + task.text
    }
  },
  {
    name: "start_date",
    label: "开始时间",
    width: 100,
    align: "center",
    editor: {
      type: "date",
      map_to: "start_date"
    }
  },
  {
    name: "end_date",
    label: "完成时间",
    width: 100,
    align: "center",
    editor: {
      type: "date",
      map_to: "end_date"
    }
  },
  {
    name: "duration",
    label: "工期",
    width: 60,
    align: "center",
    editor: {
      type: "number",
      map_to: "duration",
      min: 0,
      max: 365
    },
    template: function (task) {
      if (task.duration === 0) return "当天"
      return task.duration + "天"
    }
  },
  {
    name: "status",
    label: "执行情况",
    width: 100,
    align: "center",
    editor: {
      type: "select",
      map_to: "status",
      options: [
        { key: "not_started", label: "未开始" },
        { key: "in_progress", label: "进行中" },
        { key: "completed", label: "已完成" },
        { key: "on_hold", label: "已暂停" },
        { key: "cancelled", label: "已取消" }
      ]
    },
    template: function (task) {
      const statusMap = {
        'completed': '<span style="color: #67c23a;">✅ 已完成</span>',
        'in_progress': '<span style="color: #409eff;">🔄 进行中</span>',
        'not_started': '<span style="color: #909399;">📅 未开始</span>',
        'on_hold': '<span style="color: #e6a23c;">⏸️ 暂停</span>',
        'cancelled': '<span style="color: #f56c6c;">❌ 已取消</span>'
      }
      return statusMap[task.status] || '<span style="color: #909399;">未开始</span>'
    }
  },
  {
    name: "progress",
    label: "完成比例",
    width: 90,
    align: "center",
    editor: {
      type: "number",
      map_to: "progress",
      min: 0,
      max: 1
    },
    template: function (task) {
      const percent = Math.round(task.progress * 100)
      let color = '#909399'
      if (percent == 100) color = '#67c23a'
      else if (percent >= 10) color = '#409eff'

      return `<span style="color: ${color}; font-weight: bold;">${percent}%</span>`
    }
  },
  {
    name: "owner",
    label: "负责人",
    width: 90,
    align: "center",
    editor: {
      type: "text",
      map_to: "owner"
    },
    template: function (task) {
      return task.owner || '<span style="color: #c0c4cc;">-</span>'
    }
  },
  {
    name: "stakeholder",
    label: "相关方",
    width: 100,
    align: "center",
    editor: {
      type: "text",
      map_to: "stakeholder"
    },
    template: function (task) {
      return task.stakeholder || '<span style="color: #c0c4cc;">-</span>'
    }
  },
  {
    name: "predecessors",
    label: "前置任务",
    width: 150,
    align: "center",
    template: function (task) {
      if (task.predecessors && task.predecessors.length > 0) {
        const predecessorNames = task.predecessors.map(predId => {
          const predTask = gantt.getTask(predId)
          return predTask ? predTask.text : `任务${predId}`
        }).join(', ')
        return `<span style="color: #409eff;">${predecessorNames}</span>`
      }
      return '<span style="color: #c0c4cc;">-</span>'
    }
  },
  {
    name: "description",
    label: "任务描述",
    width: 200,
    editor: {
      type: "text",
      map_to: "description"
    },
    template: function (task) {
      const description = task.description || ''
      if (description) {
        // 如果description长度超过20个字符，显示省略号并在title中显示完整内容
        const displayText = description.length > 20 ? description.substring(0, 20) + '...' : description
        return `<span title="${description.replace(/"/g, '&quot;')}">${displayText}</span>`
      }
      return '<span style="color: #c0c4cc;">-</span>'
    }
  }
]

// 合并所有列（基础列 + 自定义列）
const getAllColumnsList = computed(() => {
  return [...allColumns, ...customColumns.value]
})

// 根据 visibleColumns 顺序排序的所有列（基础列 + 自定义列）
const sortedAllColumns = computed(() => {
  const columnOrder = visibleColumns.value
  // 合并所有列
  const allColumnsList = [...allColumns, ...customColumns.value]

  // 按照 visibleColumns 的顺序排序
  return allColumnsList.sort((a, b) => {
    const indexA = columnOrder.indexOf(a.name)
    const indexB = columnOrder.indexOf(b.name)
    // 如果都不在visibleColumns中，保持原顺序
    if (indexA === -1 && indexB === -1) return 0
    // 如果a不在visibleColumns中，b在前
    if (indexA === -1) return 1
    // 如果b不在visibleColumns中，a在前
    if (indexB === -1) return -1
    // 都在visibleColumns中，按照visibleColumns的顺序
    return indexA - indexB
  })
})

// 添加自定义列对话框
const showAddColumnDialog = ref(false)
const newColumnForm = ref({
  name: '',
  label: '',
  width: 100,
  align: 'center'
})

// 添加自定义列
const addCustomColumn = () => {
  if (!newColumnForm.value.name || !newColumnForm.value.label) {
    ElMessage.warning('请输入列名称和显示名称')
    return
  }

  // 检查列名是否已存在
  const exists = getAllColumnsList.value.some(col => col.name === newColumnForm.value.name)
  if (exists) {
    ElMessage.warning('该列名已存在')
    return
  }

  // 添加自定义列
  // 使用局部变量保存列名，避免闭包问题
  const columnName = newColumnForm.value.name
  const customColumn = {
    name: columnName,
    label: newColumnForm.value.label,
    width: newColumnForm.value.width || 100,
    align: newColumnForm.value.align || 'center',
    editor: {
      type: "text",
      map_to: columnName
    },
    template: function (task) {
      return task[columnName] || '<span style="color: #c0c4cc;">-</span>'
    },
    isCustom: true  // 标记为自定义列
  }

  customColumns.value.push(customColumn)
  visibleColumns.value.push(columnName)

  // 防止新加的字段内联编辑时显示undefined
  gantt.eachTask(function (task) {
    if (task[columnName] === undefined) {
      task[columnName] = ''
    }
  })

  showAddColumnDialog.value = false

  // 重置表单
  newColumnForm.value = {
    name: '',
    label: '',
    width: 100,
    align: 'center'
  }

  // 更新列显示
  updateColumnVisibility()
}


// 生命周期钩子
onMounted(async () => {

  // 加载Grid宽度设置
  loadGridWidth()

  // 获取URL参数
  const params = new URLSearchParams(window.location.search)
  let code = params.get('code')
  urlParams.value = { code }


  // 设置当前项目代码
  currentProjectCode.value = code || ''

  await loadInitialData(code)
  initGantt()

  // 初始化拖拽排序
  initColumnDragSort()

  // 监听窗口尺寸变化
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  // 清理Grid拖拽事件监听器
  if (isGridResizing.value) {
    document.removeEventListener('mousemove', handleGridResize)
    document.removeEventListener('mouseup', endGridResize)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }
})


// 处理窗口尺寸变化
const handleResize = () => {
  if (gantt && ganttContainer.value) {
    setTimeout(() => {
      gantt.setSizes()
      gantt.render()
    }, 100)
  }
}

// 监听字段显示变化
watch(visibleColumns, () => {
  // 确保甘特图已经初始化
  if (gantt && gantt.config && gantt.render) {
    updateColumnVisibility()
  }
}, { deep: true })

// 监听拖拽排序开关变化
watch(dragSortEnabled, (enabled) => {
  if (gantt && gantt.config) {
    if (enabled) {
      gantt.config.order_branch = true
      gantt.config.order_branch_free = true
      // 如果任务数量较多，使用marker模式提升性能
      if (tasks.value.length > 50) {
        gantt.config.order_branch = "marker"
      }
      ElMessage.success('拖拽排序已启用')
    } else {
      gantt.config.order_branch = false
      gantt.config.order_branch_free = false
      ElMessage.success('拖拽排序已禁用')
    }

    // 重新渲染甘特图以应用配置
    if (gantt.render) {
      gantt.render()
    }
  }
})

// 监听基线显示开关变化
watch(baselineVisible, (visible) => {
  if (gantt && gantt.render) {
    if (visible) {
      ElMessage.success('基线已显示')
    } else {
      ElMessage.success('基线已隐藏')
    }
    // 重新渲染基线图层
    gantt.render()
  }
})

// 加载初始数据
const loadInitialData = async (code = null) => {
  try {
    loading.value = true
    const data = await loadGanttData(code);
    if (data == null) {
      loading.value = false;
      ElMessage.error(`未能找到${code}对应的进度计划`)
      return;
    }
    tasks.value = data.tasks
    links.value = data.links
    projectInfo.value = data.projectInfo

    // 确保projectInfo有customColumns字段
    if (!projectInfo.value.customColumns) {
      projectInfo.value.customColumns = []
    }

    // 恢复自定义列（需要重新创建template函数）
    if (projectInfo.value.customColumns.length > 0) {
      customColumns.value = projectInfo.value.customColumns.map(col => ({
        ...col,
        template: function (task) {
          return task[col.name] || '<span style="color: #c0c4cc;">-</span>'
        }
      }))
    } else {
      customColumns.value = []
    }

    // 恢复可见字段配置
    if (projectInfo.value.visibleColumns && projectInfo.value.visibleColumns.length > 0) {
      visibleColumns.value = projectInfo.value.visibleColumns
    } else {
      // 使用默认配置
      visibleColumns.value = [...defaultVisibleColumns]
    }

    document.title = `${projectInfo.value.name} - 星甘StarGantt|开源免费的在线甘特图制作平台|专业的项目进度管理工具`

  } catch (error) {
    ElMessage.error('数据加载失败，请刷新页面重试')
  } finally {
    loading.value = false
    // 延迟执行，确保DOM已经渲染
    nextTick(() => {
      updateColumnVisibility()
    })
  }
}

// 初始化甘特图
const initGantt = () => {
  nextTick(() => {
    // 基础配置
    gantt.config.date_format = '%Y-%m-%d'
    gantt.config.xml_date = '%Y-%m-%d'  // 添加XML日期格式
    gantt.config.api_date = '%Y-%m-%d %H:%i:%s'  // 添加API日期格式
    gantt.config.autosize = false  // 关闭自动调整大小，使用固定高度
    gantt.config.row_height = 28
    gantt.config.task_height = 20
    gantt.config.grid_width = gridWidth.value
    gantt.config.drag_resize = true
    gantt.config.drag_move = true
    gantt.config.drag_progress = true
    gantt.config.sort = true
    gantt.config.scrollY = "y"     // 启用垂直滚动
    gantt.config.scrollX = "x"     // 启用水平滚动

    // 启用行拖动排序功能
    gantt.config.order_branch = true        // 启用同级任务拖动排序
    gantt.config.order_branch_free = true   // 启用跨级任务拖动排序

    // 如果任务数量较多，使用marker模式提升性能
    if (tasks.value.length > 50) {
      gantt.config.order_branch = "marker"
    }

    // 时间轴列宽配置
    gantt.config.min_column_width = 30  // 最小列宽（像素）
    gantt.config.subscales = []         // 子刻度配置

    //自定义布局，只有甘特图timeline部分需要横向滚动条
    gantt.config.layout = {
      css: "gantt_container",
      rows: [
        {
          cols: [
            { view: "grid", id: "grid", width: gridWidth.value, scrollY: "scrollVer" },
            {
              rows: [
                { view: "timeline", id: "timeline", scrollX: "scrollHor", scrollY: "scrollVer" },
                { view: "scrollbar", scroll: "x", id: "scrollHor" }
              ]
            },
            { view: "scrollbar", scroll: "y", id: "scrollVer" }
          ]
        }
      ]
    };

    // 任务类型配置
    gantt.config.types = {
      'task': 'task',
      'project': 'project',
      'milestone': 'milestone'
    }

    // 层级结构优化
    gantt.config.open_tree_initially = true  // 默认展开树形结构
    gantt.config.auto_scheduling = false     // 关闭自动调度
    gantt.config.auto_scheduling_strict = false
    gantt.config.work_time = false            // 禁用工作时间，如果启用则不能选则周末等
    gantt.config.correct_work_time = false    // 禁用调整工作时间

    // 启用内联编辑功能
    gantt.config.readonly = false            // 保持可编辑状态
    gantt.config.drag_links = true          // 启用拖拽创建依赖
    gantt.config.details_on_dblclick = false // 禁用双击打开详情，使用自定义编辑对话框
    gantt.config.inline_editors_date_format = "%Y-%m-%d"  // 日期编辑器格式

    // 防止列宽度自动调整
    gantt.config.fit_tasks = false          // 禁用任务自动适应
    gantt.config.grid_elastic_columns = false // 禁用弹性列宽

    // 禁用内置弹窗，使用自定义编辑对话框
    gantt.config.lightbox = {
      sections: []  // 清空所有内置编辑器配置
    }

    // 网格行样式
    gantt.templates.grid_row_class = function (start, end, task) {
      let css = ""
      if (task.type === 'project') {
        css += "gantt_project_row "
      }
      // 添加背景色样式
      if (task.backgroundColor) {
        css += task.backgroundColor + ' '
      }
      return css
    }
    // 时间轴列样式 - 周末区分
    gantt.templates.timeline_cell_class = function (task, date) {
      let css = ""
      const day = date.getDay()

      // 周六 (6) 和周日 (0) 添加周末样式
      if (day === 0 || day === 6) {
        css += "gantt_saturday "
      }

      return css
    }

    // 去掉默认的文件夹和文件图标，只保留折叠按钮
    gantt.templates.grid_folder = function (item) {
      return "" // 去掉文件夹图标
    }

    gantt.templates.grid_file = function (item) {
      return "" // 去掉文件图标
    }

    gantt.templates.grid_blank = function (item) {
      return "" // 保持空白
    }

    gantt.plugins({
      keyboard_navigation: true,
      undo: true
    });

    // 添加快捷键ctrl+z撤销
    gantt.addShortcut("ctrl+z", function (e) {
      gantt.undo();
    });

    // 添加快捷键ctrl+q新建任务
    gantt.addShortcut("ctrl+q", function (e) {
      addTask();
    });

    gantt.attachEvent("onContextMenu", function (id, linkId, e) {
      // 如果右键点击的是任务（id存在）
      if (id) {
        const task = gantt.getTask(id)
        if (task) {
          currentTask.value = task

          // 获取菜单位置
          let x = e.clientX
          let y = e.clientY

          contextMenuX.value = x
          contextMenuY.value = y
          contextMenuVisible.value = true

          // 菜单显示后调整位置，避免超出屏幕
          nextTick(() => {
            const menu = document.querySelector('.gantt-context-menu')
            if (menu) {
              if (x + menu.offsetWidth > window.innerWidth) {
                contextMenuX.value = x - menu.offsetWidth
              }
              if (y + menu.offsetHeight > window.innerHeight) {
                contextMenuY.value = y - menu.offsetHeight
              }
            }
          })
        }
      }

      e.preventDefault()
      return true;
    });

    gantt.attachEvent("onTaskLoading", function (task) {
      task.planned_start = gantt.date.parseDate(task.planned_start, "xml_date");
      task.planned_end = gantt.date.parseDate(task.planned_end, "xml_date");
      return true;
    });

    // 事件监听
    gantt.attachEvent("onTaskClick", (id, e) => {
      currentTask.value = gantt.getTask(id)
      return true
    })

    //拖动链接甘特图两个任务时建立关系
    gantt.attachEvent("onAfterLinkAdd", function (id, link) {
      //判断link是否存在
      if (links.value.find(l => l.id == id)) {
        return
      }

      const newlink = {
        id: getNextLinkId(),
        source: parseInt(link.source),
        target: parseInt(link.target),
        type: "0"  // 完成-开始关系
      }
      //更新task的前置任务
      const task = tasks.value.find(t => t.id == newlink.target)
      if (task != null && task.predecessors != null && task.predecessors.indexOf(newlink.source) == -1) {
        task.predecessors.push(newlink.source)
      }

      // 添加到links数组
      links.value.push(newlink)
    })

    // 添加双击事件监听
    gantt.attachEvent("onTaskDblClick", (id, e) => {
      const task = gantt.getTask(id)
      openEditDialog(task)
      return false  // 阻止默认行为
    })

    // 添加行拖动排序事件监听
    gantt.attachEvent("onBeforeRowDragEnd", (id, parent, tindex) => {
      // 检查是否启用拖拽排序
      if (!dragSortEnabled.value) {
        ElMessage.warning('拖拽排序功能已禁用')
        return false
      }

      // 获取被拖动的任务
      const draggedTask = gantt.getTask(id)

      // 可以添加更多限制逻辑
      // 例如：防止里程碑任务被拖拽到项目任务下面
      if (draggedTask.type === 'milestone' && parent !== draggedTask.parent) {
        ElMessage.warning('里程碑任务不能移动到其他父任务下')
        return false
      }

      return true  // 允许拖动
    })

    gantt.attachEvent("onRowDragEnd", (id, target) => {
      // 更新本地任务数组的顺序
      updateTaskOrderInArray(id, target)

      ElMessage.success('任务顺序已调整')
    })

    // 添加行拖动开始事件
    gantt.attachEvent("onRowDragStart", (id, target, e) => {
      // 检查是否启用拖拽排序
      if (!dragSortEnabled.value) {
        return false
      }

      return true
    })

    gantt.attachEvent("onBeforeTaskChanged", (id, mode, oldTask) => {
      let newTaskObj = tasks.value.find(t => t.id == oldTask.id)
      updateCascade(oldTask, newTaskObj)
      return true;
    })

    gantt.attachEvent("onAfterTaskUpdate", (id, task) => {
      // 甘特图里面更新后，更新响应式数组中的任务 
      const index = tasks.value.findIndex(t => t.id == id)
      if (index !== -1) {
        syncTaskProgressAndStatus(task)
        //重新计算父级任务的progress
        recalculateParentTaskProgress(task)
        updateCascade(tasks.value[index], task)
        tasks.value[index] = { ...tasks.value[index], ...task }
      }
    })


    gantt.attachEvent("onAfterTaskAdd", (id, task) => {
      addTaskToArray(task)
    })

    gantt.attachEvent("onAfterTaskDelete", (id, task) => {
      ElMessage.success(`删除任务: ${task.text}`)
      removeTaskFromArray(id)
    })

    // 在甘特图渲染后更新图层
    gantt.attachEvent("onGanttRender", () => {
      setTimeout(renderCustomTaskLayer, 0)
    })

    // 在滚动后更新图层
    gantt.attachEvent("onGanttScroll", () => {
      renderCustomTaskLayer()
    })

    // 初始化甘特图
    gantt.init(ganttContainer.value)

    // 设置甘特图高度以支持滚动
    setTimeout(() => {
      gantt.setSizes()
      gantt.render()

      // 初始化完成后，根据可见列调整Grid宽度
      const initialVisibleCols = allColumns.filter(col => visibleColumns.value.includes(col.name))
      adjustGridWidthByColumns(initialVisibleCols)

      // 初始渲染自定义图层
      renderCustomTaskLayer()
    }, 100)

    // 加载数据
    loadData()

    // 添加Grid分割线拖拽手柄
    gantt.attachEvent("onGanttRender", () => {
      addGridResizeHandle()
    })

    // 初始添加拖拽手柄
    setTimeout(() => {
      addGridResizeHandle()
      // 确保图层在所有初始化完成后渲染
      renderCustomTaskLayer()
    }, 500)

    // 添加全局点击事件，关闭右键菜单
    document.addEventListener('click', () => {
      contextMenuVisible.value = false
    })
  })
}

// 重新计算父级任务的progress
const recalculateParentTaskProgress = (task) => {
  const parentTask = tasks.value.find(t => t.id == task.parent)
  if (parentTask) {
    let childTasks = tasks.value.filter(t => t.parent == parentTask.id)
    let childTasksProgress = childTasks.reduce((sum, t) => sum + Number(t.progress || 0), 0)
    parentTask.progress = childTasksProgress / childTasks.length

    syncTaskProgressAndStatus(parentTask)
  }
}

// 同步任务进度和状态
const syncTaskProgressAndStatus = (task) => {
  if (task.progress > 0 && task.status == 'not_started') {
    task.status = 'in_progress'
  }
  if (task.progress == 1) { //直接进度调整为100%，则状态调整为完成
    task.status = 'completed'
  }
  
  if (task.progress < 1 && task.status == 'completed') { //直接选中完成，则百分比调整为100%
    task.progress = 1
  }
}

// 计算本月第几周的函数
const getWeekOfMonth = (date) => {
  const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1)
  const firstWeekday = firstDayOfMonth.getDay() // 0是周日，1是周一...
  const dayOfMonth = date.getDate()

  // 计算本月第几周（从1开始）
  const weekOfMonth = Math.ceil((dayOfMonth + firstWeekday) / 7)
  return weekOfMonth
}


// 加载数据
const loadData = () => {
  // 同步前置任务和链接
  syncPredecessorsWithLinks()

  gantt.parse({
    data: tasks.value,
    links: links.value
  })

}

// 同步前置任务和链接
const syncPredecessorsWithLinks = () => {
  // 清空现有链接，重新根据前置任务生成
  const newLinks = []
  let linkId = 1

  tasks.value.forEach(task => {
    if (task.predecessors && task.predecessors.length > 0) {
      task.predecessors.forEach(predId => {
        // 检查前置任务是否存在
        const predTask = tasks.value.find(t => t.id === predId)
        if (predTask) {
          newLinks.push({
            id: linkId++,
            source: predId,
            target: task.id,
            type: "0"
          })
        }
      })
    }
  })

  // 更新links数组
  links.value = newLinks
}

// 计算工期（基于开始时间和完成时间）- 编辑任务
const calculateDurationForEdit = () => {
  if (editTask.value.start_date && editTask.value.end_date) {
    const startDate = new Date(editTask.value.start_date)
    const endDate = new Date(editTask.value.end_date)

    if (endDate > startDate) {
      // 计算天数差异（包含小数）
      const timeDiff = endDate.getTime() - startDate.getTime()
      const daysDiff = timeDiff / (1000 * 60 * 60 * 24)
      editTask.value.duration = Math.max(1, Math.round(daysDiff)) // 保留1位小数，最小0.1天
    } else if (endDate <= startDate) {
      // 如果结束时间不晚于开始时间，设置为最小工期
      editTask.value.duration = 0.1
    }
  }
}

// 计算结束时间（基于开始时间和工期）- 编辑任务
const calculateEndDateForEdit = () => {
  if (editTask.value.start_date && editTask.value.duration) {
    const startDate = new Date(editTask.value.start_date)
    const endDate = new Date(startDate.getTime() + editTask.value.duration * 24 * 60 * 60 * 1000)
    editTask.value.end_date = endDate
  }
}

// 添加任务
const addTask = () => {
  const startDate = currentTask.value ? currentTask.value.end_date : new Date()  //如果选中了，则直接用选中任务的结束日期
  const endDate = new Date(startDate.getTime() + 3 * 24 * 60 * 60 * 1000) // 默认3天后

  const task = {
    id: getNextId(),
    text: '',
    start_date: dayjs(startDate).format('YYYY-MM-DD'),
    end_date: dayjs(endDate).format('YYYY-MM-DD'),
    planned_start: '',
    planned_end: '',
    duration: 3,
    progress: 0,
    type: 'task',
    parent: currentTask.value ? currentTask.value.parent : 0,
    status: 'not_started',
    owner: '',
    stakeholder: '',
    description: '',
    predecessors: [],
    backgroundColor: ''
  }

  // 初始化自定义列字段
  customColumns.value.forEach(col => {
    task[col.name] = ''
  })

  gantt.addTask(task, currentTask.value ? currentTask.value.parent : 0)

  if (currentTask.value) {
    // 将新任务插入到tasks数组中选中任务的下一个位置
    const taskIndex = tasks.value.findIndex(t => t.id == task.id)
    if (taskIndex !== -1) {
      // 从原位置移除
      const [newTaskObj] = tasks.value.splice(taskIndex, 1)
      // 插入到选中任务的下一个位置
      tasks.value.splice(currentTask.value.$index + 1, 0, newTaskObj)

      // 重新加载甘特图数据以更新显示顺序
      gantt.clearAll()
      loadData()
    }
  }
  //定位到最新插入的任务并聚焦文本列
  gantt.showTask(task.id)

  // 聚焦文本列
  setTimeout(() => {
    const taskRow = document.querySelector(`.gantt_row[task_id="${task.id}"]`)
    if (taskRow) {
      const textCell = taskRow.querySelector('.gantt_cell:nth-child(2)')
      if (textCell) {
        textCell.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        setTimeout(() => {
          const input = document.querySelector('.gantt_grid input')
          if (input) {
            input.focus()
            input.select()
          }
        }, 100)
      }
    }
  }, 300)

  // 根据前置任务创建链接
  createLinksFromPredecessors(task.id, task.predecessors)
}

// 打开编辑任务对话框
const openEditDialog = (task) => {
  // 确保开始日期格式正确
  let startDate
  if (task.start_date) {
    if (typeof task.start_date === 'string') {
      startDate = new Date(task.start_date)
    } else if (task.start_date instanceof Date) {
      startDate = task.start_date
    } else {
      startDate = new Date()
    }
  } else {
    startDate = new Date()
  }

  // 确保结束日期格式正确
  let endDate
  if (task.end_date) {
    if (typeof task.end_date === 'string') {
      endDate = new Date(task.end_date)
    } else if (task.end_date instanceof Date) {
      endDate = task.end_date
    } else {
      // 如果没有结束日期，根据开始日期和工期计算
      const duration = task.duration || 1
      endDate = new Date(startDate.getTime() + duration * 24 * 60 * 60 * 1000)
    }
  } else {
    // 如果没有结束日期，根据开始日期和工期计算
    const duration = task.duration || 1
    endDate = new Date(startDate.getTime() + duration * 24 * 60 * 60 * 1000)
  }

  editTask.value = {
    id: task.id,
    text: task.text || '',
    start_date: startDate,
    end_date: endDate,
    planned_start: task.planned_start || '',
    planned_end: task.planned_end || '',
    duration: task.duration || 1,
    progress: task.progress || 0,
    type: task.type || 'task',
    parent: task.parent || 0,
    status: task.status || 'not_started',
    owner: task.owner || '',
    stakeholder: task.stakeholder || '',
    description: task.description || '',
    predecessors: task.predecessors || [],
    backgroundColor: task.backgroundColor || ''
  }

  //将自定义列字段复制到编辑任务表单
  customColumns.value.forEach(col => {
    editTask.value[col.name] = task[col.name] || ''
  })

  showEditDialog.value = true
}

// 更新任务
const updateTask = () => {
  if (!editTask.value.text) {
    ElMessage.warning('请输入任务名称')
    return
  }

  const updatedTask = {
    id: editTask.value.id,
    text: editTask.value.text,
    start_date: editTask.value.start_date,
    end_date: editTask.value.end_date,
    planned_start: editTask.value.planned_start,
    planned_end: editTask.value.planned_end,
    duration: editTask.value.duration,
    progress: editTask.value.progress,
    type: editTask.value.type,
    parent: editTask.value.parent,
    status: editTask.value.status,
    owner: editTask.value.owner,
    stakeholder: editTask.value.stakeholder,
    description: editTask.value.description,
    predecessors: editTask.value.predecessors || [],
    backgroundColor: editTask.value.backgroundColor || ''
  }

  //将自定义列字段复制到更新任务表单
  customColumns.value.forEach(col => {
    updatedTask[col.name] = editTask.value[col.name] || ''
  })

  try {

    // 获取原任务
    const originalTask = gantt.getTask(editTask.value.id)
    const newPredecessors = updatedTask.predecessors || []

    // 更新前置任务链接
    updateTaskLinks(editTask.value.id, newPredecessors)

    updateCascade(originalTask, updatedTask)

    // 更新甘特图中的任务
    gantt.updateTask(editTask.value.id, updatedTask)

    showEditDialog.value = false
    ElMessage.success('任务更新成功')

    // 强制重新渲染甘特图
    setTimeout(() => {
      gantt.render()
    }, 100)
  } catch (error) {
    console.error('更新任务失败:', error)
    ElMessage.error('更新任务失败: ' + error.message)
  }
}

// 级联更新任务
const updateCascade = (originalTask, updatedTask) => {
  if (!cascade.value) return;

  //如果改变了结束日期，则更新所有的后续任务开始和结束日期
  if (!dayjs(originalTask.end_date).isSame(updatedTask.end_date)) {
    //计算改变的日期差
    const dateDiff = dayjs(updatedTask.end_date).diff(dayjs(originalTask.end_date), 'day')
    let successors = getAllSuccessors(updatedTask.id, links.value)
    successors.forEach(successorId => {
      let index = tasks.value.findIndex(t => t.id === successorId)
      if (index !== -1) {
        tasks.value[index].start_date = dayjs(tasks.value[index].start_date).add(dateDiff, 'day').toDate()
        tasks.value[index].end_date = dayjs(tasks.value[index].end_date).add(dateDiff, 'day').toDate()
      }
    })
  }

  //如果改变了开始日期，则更新所有的前置任务开始和结束日期
  if (!dayjs(originalTask.start_date).isSame(updatedTask.start_date)) {
    //计算改变的日期差
    const dateDiff = dayjs(updatedTask.start_date).diff(dayjs(originalTask.start_date), 'day')
    let predecessors = getAllPredecessors(updatedTask.id, links.value)
    predecessors.forEach(predecessorId => {
      let index = tasks.value.findIndex(t => t.id === predecessorId)
      if (index !== -1) {
        tasks.value[index].start_date = dayjs(tasks.value[index].start_date).add(dateDiff, 'day').toDate()
        tasks.value[index].end_date = dayjs(tasks.value[index].end_date).add(dateDiff, 'day').toDate()
      }
    })
  }

  setTimeout(() => {
    gantt.render()
  }, 100)

}
// 从右键菜单打开编辑对话框
const contextMenuOpenEditDialog = () => {
  contextMenuVisible.value = false
  openEditDialog(currentTask.value)
}

const getNextId = () => {
  return generateNewTaskId(tasks.value)
}

const addTaskToArray = (task) => {
  tasks.value.push({ ...task })
}

const removeTaskFromArray = (id) => {
  const index = tasks.value.findIndex(t => t.id == id)
  if (index !== -1) {
    tasks.value.splice(index, 1)
  }

  //删除links里面与id相关的链接
  links.value = links.value.filter(l => l.source != id && l.target != id)

  //删除前置任务
  tasks.value.forEach(t => {
    if (t.predecessors && t.predecessors.indexOf(id) !== -1) {
      t.predecessors = t.predecessors.filter(p => p != id)
    }
  })
}

// 更新任务在数组中的顺序
const updateTaskOrderInArray = (draggedTaskId, targetInfo) => {
  try {
    const draggedTaskIndex = tasks.value.findIndex(t => t.id == draggedTaskId)
    if (draggedTaskIndex === -1) {
      return
    }

    // 移除被拖动的任务
    const [draggedTask] = tasks.value.splice(draggedTaskIndex, 1)

    let targetIndex = 0
    let isNext = false

    // 解析target信息
    if (typeof targetInfo === 'string' && targetInfo.startsWith('next:')) {
      // target格式为 "next:targetId"，表示应该插入到目标任务之后
      const targetId = targetInfo.substring(5) // 移除 "next:" 前缀
      const targetTaskIndex = tasks.value.findIndex(t => t.id == targetId)
      if (targetTaskIndex !== -1) {
        targetIndex = targetTaskIndex + 1
        isNext = true
      }
    } else {
      // target为任务ID，表示应该插入到目标任务之前
      const targetTaskIndex = tasks.value.findIndex(t => t.id == targetInfo)
      if (targetTaskIndex !== -1) {
        targetIndex = targetTaskIndex
      }
    }

    // 确保索引在有效范围内
    targetIndex = Math.max(0, Math.min(targetIndex, tasks.value.length))

    // 插入到新位置
    tasks.value.splice(targetIndex, 0, draggedTask)

    // 触发响应式更新
    tasks.value = [...tasks.value]
  } catch (error) {
    ElMessage.error('更新任务顺序失败')
  }
}

// 获取可选择的前置任务列表
const availableTasksForPredecessors = (currentTaskId) => {
  return tasks.value.filter(task => {
    // 排除当前任务本身
    if (task.id === currentTaskId) return false

    // 排除已经是当前任务子任务的任务（避免循环依赖）
    if (task.parent === currentTaskId) return false

    // 排除项目类型的任务作为前置任务（项目通常是容器）
    if (task.type === 'project') return false

    return true
  })
}

// 根据前置任务创建链接
const createLinksFromPredecessors = (taskId, predecessors) => {
  if (!predecessors || predecessors.length === 0) return

  predecessors.forEach(predId => {
    const linkId = getNextLinkId()
    const link = {
      id: linkId,
      source: predId,
      target: taskId,
      type: "0"  // 完成-开始关系
    }

    // 添加到links数组
    links.value.push(link)

    // 添加到甘特图
    gantt.addLink(link)
  })
}

// 更新任务链接
const updateTaskLinks = (taskId, newPredecessors) => {
// 删除旧的链接
  let linkToRemoves = links.value.filter(link => link.target === taskId)
  linkToRemoves.forEach(link => {
    gantt.deleteLink(link.id)
    const linkIndex = links.value.findIndex(l => l.id === link.id)
    if (linkIndex !== -1) {
      links.value.splice(linkIndex, 1)
    }
  })
  createLinksFromPredecessors(taskId, newPredecessors)
}

// 获取下一个链接ID
const getNextLinkId = () => {
  if (links.value.length === 0) return 1
  return Math.max(...links.value.map(link => link.id)) + 1
}



// 更新字段可见性
const updateColumnVisibility = () => {

  // 按照 visibleColumns 的顺序来排列列
  const filteredColumns = []
  const allColumnsList = getAllColumnsList.value

  // 遍历 visibleColumns，按顺序添加到 filteredColumns
  visibleColumns.value.forEach(columnName => {
    const column = allColumnsList.find(col => col.name === columnName)
    if (column) {
      filteredColumns.push({ ...column }) // 创建副本，避免修改原始定义
    }
  })

  gantt.config.columns = filteredColumns

  // 根据可见列数量动态调整Grid宽度
  adjustGridWidthByColumns(filteredColumns)

  // 重新渲染甘特图
  if (gantt && gantt.render) {
    gantt.render()
  }
}

// 初始化列拖拽排序
const initColumnDragSort = () => {
  nextTick(() => {
    // 初始化所有列的拖拽排序（基础列 + 自定义列）
    if (allColumnsContainer.value && allColumnsContainer.value.$el) {
      Sortable.create(allColumnsContainer.value.$el, {
        animation: 150,
        handle: '.drag-handle',
        draggable: '.draggable-column-item',
        ghostClass: 'sortable-ghost',
        onEnd: (evt) => {
          // 获取拖拽后的DOM顺序
          const items = Array.from(evt.to.children)
          const newOrder = items.map(item => {
            // 直接从元素上获取 data-column-name 属性
            const columnName = item.getAttribute('data-column-name')
            // 如果直接获取不到，尝试从子元素获取
            if (!columnName) {
              const checkbox = item.querySelector('[data-column-name]')
              return checkbox ? checkbox.getAttribute('data-column-name') : null
            }
            return columnName
          }).filter(name => name)

          // 更新 visibleColumns 的顺序
          updateColumnsOrder(newOrder)
        }
      })
    }
  })
}

// 更新列顺序（简化版，支持所有列拉通排序）
const updateColumnsOrder = (newOrder) => {
  // 创建新的 visibleColumns 数组
  const newVisibleColumns = []

  // 按新顺序添加所有可见的列
  newOrder.forEach(colName => {
    if (visibleColumns.value.includes(colName)) {
      newVisibleColumns.push(colName)
    }
  })

  // 添加那些在 visibleColumns 中但不在 newOrder 中的列（保持原顺序）
  visibleColumns.value.forEach(colName => {
    if (!newVisibleColumns.includes(colName)) {
      newVisibleColumns.push(colName)
    }
  })

  // 更新 visibleColumns
  visibleColumns.value = newVisibleColumns
}





// 基线渲染函数
const renderCustomTaskLayer = () => {
  // 遍历所有任务，渲染基线
  gantt.eachTask((task) => {
    try {
      // 获取任务对应的任务线元素
      const taskLine = ganttContainer.value?.querySelector(`.gantt_task_line[task_id="${task.id}"]`)
      if (!taskLine) return

      // 移除旧的基线（如果存在）
      const oldBaseline = taskLine.parentElement?.querySelector(`.baseline[data-task-id="${task.id}"]`)
      if (oldBaseline) {
        oldBaseline.remove()
      }

      // 如果基线显示开关关闭，则不渲染
      if (!baselineVisible.value) {
        return
      }

      // 如果任务有计划时间，则渲染基线
      if (task.planned_start && task.planned_end) {
        try {
          const taskPosition = gantt.getTaskPosition(task, task.planned_start, task.planned_end)
          const el = document.createElement('div')
          el.className = 'baseline'
          el.style.position = 'absolute'
          el.style.top = taskPosition.top + 21 + 'px'
          el.style.left = taskPosition.left + 'px'
          el.style.width = taskPosition.width + 'px'
          el.setAttribute('data-task-id', task.id)

          if (task.type == 'milestone') {
            el.style.border = '1px solid #000'
            el.style.borderRadius = '50%'
            el.style.height = '10px'
            el.style.width = '10px'
          }
          taskLine.insertAdjacentElement('afterend', el)  //放在gantt_task_line后面同级
        } catch (e) {
          // 任务不在可见范围内或其他错误，跳过
        }
      }
    } catch (error) {
      console.error('渲染基线图层失败:', error)
    }
  })
}


</script>

<style scoped>
.gantt-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

/* Outlook风格工具栏 */
.outlook-toolbar {
  display: flex;
  align-items: stretch;
  background: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
  height: 40px;
  padding: 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

/* 品牌区域 */
.brand-section {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 0 16px;
  border-right: 1px solid #dee2e6;
  min-width: 260px;
  height: 100%;
}

.app-logo {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-right: 12px;
}

.logo-icon {
  width: 20px;
  height: 20px;
  color: #0078d4;
}

.app-name {
  font-size: 14px;
  font-weight: 600;
  color: #323130;
}

.project-selector {
  flex: 1;
}

.project-info {
  display: flex;
  flex-direction: column;
  padding: 4px 8px;
  border-radius: 3px;
  cursor: pointer;
  transition: background-color 0.15s ease;
  position: relative;
  justify-content: center;
  height: 32px;
}

.project-info:hover {
  background-color: #f3f2f1;
}

.project-title {
  font-size: 13px;
  font-weight: 600;
  color: #323130;
  line-height: 1.1;
}

.project-meta {
  font-size: 11px;
  color: #605e5c;
  line-height: 1.1;
  margin-top: 1px;
}

.dropdown-arrow {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  color: #605e5c;
}

/* 项目下拉菜单 */
.project-menu {
  min-width: 320px;
}

.project-details {
  padding: 16px;
  border-bottom: 1px solid #edebe9;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
}

.detail-row:last-child {
  margin-bottom: 0;
}

.detail-row .label {
  color: #605e5c;
  font-weight: 500;
}

.detail-row .value {
  color: #323130;
  font-weight: 400;
}

.detail-row .value.readonly {
  color: #909399;
}

/* 可编辑字段样式 */
.editable-field {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;
  min-height: 28px;
}

.editable-field:hover {
  background-color: #f5f7fa;
  border-color: #e4e7ed;
}

.editable-field .value.editable {
  flex: 1;
  color: #409eff;
  word-wrap: break-word;
  word-break: break-all;
  white-space: pre-wrap;
  max-width: 300px;
  line-height: 1.4;
}

.editable-field .edit-icon {
  font-size: 12px;
  color: #c0c4cc;
  opacity: 0;
  transition: opacity 0.2s ease;
  margin-top: 2px;
  flex-shrink: 0;
}

.editable-field:hover .edit-icon {
  opacity: 1;
}

/* 内联编辑输入框样式 */
.inline-edit-input,
.inline-edit-textarea {
  margin-top: 4px;
}

.inline-edit-input :deep(.el-input__wrapper) {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.inline-edit-textarea :deep(.el-textarea__inner) {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
  resize: none;
  min-width: 300px;
  /* 设置最小宽度 */
  max-width: 500px;
  /* 设置最大宽度 */
}

.textarea-container {
  margin-top: 4px;
}

.edit-hint {
  font-size: 11px;
  color: #909399;
  margin-top: 4px;
  text-align: right;
}

.project-actions {
  padding: 12px 16px;
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

/* 操作区域 */
.action-section {
  display: flex;
  align-items: center;
  flex: 1;
  padding: 0 12px;
  gap: 4px;
  height: 100%;
}

/* 项目切换区域 */
.project-switch-section {
  margin-right: 8px;
}

.project-selector {
  width: 200px;
  height: 32px;
}

.project-selector :deep(.el-input) {
  height: 32px;
}

.project-selector :deep(.el-input__wrapper) {
  border-radius: 3px;
  border: 1px solid #d1d1d1;
  background: #ffffff;
  transition: all 0.15s ease;
  padding-left: 32px;
}

.project-selector :deep(.el-input__wrapper):hover {
  border-color: #c7c7c7;
  background: #f3f2f1;
}

.project-selector :deep(.el-input__wrapper.is-focus) {
  border-color: #0078d4;
  box-shadow: 0 0 0 1px #0078d4;
}

.project-selector :deep(.el-input__inner) {
  height: 30px;
  line-height: 30px;
  font-size: 13px;
  color: #323130;
}

.project-selector :deep(.el-input__prefix) {
  left: 8px;
  color: #605e5c;
}

.project-selector :deep(.el-select__caret) {
  color: #605e5c;
  font-size: 12px;
}

/* 项目选项样式 */
.project-option {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.project-name {
  font-size: 13px;
  font-weight: 500;
  color: #323130;
  line-height: 1.2;
}

.project-code {
  font-size: 11px;
  color: #605e5c;
  line-height: 1.2;
}

/* Outlook按钮样式 */
.outlook-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 8px;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
  font-size: 11px;
  color: #323130;
  gap: 4px;
  min-width: 50px;
}

.outlook-btn:hover {
  background-color: #f3f2f1;
  border-color: #c7c7c7;
  color: #323130;
}

.outlook-btn.primary {
  background-color: #0078d4;
  border-color: #0078d4;
  color: white;
}

.outlook-btn.primary:hover {
  background-color: #106ebe;
  border-color: #106ebe;
  color: white;
}

.outlook-btn.starred {
  background-color: #f56c6c;
  border-color: #f56c6c;
  color: white;
}

.outlook-btn.starred:hover {
  background-color: #f78989;
  border-color: #f78989;
  color: white;
}

/* 分体按钮样式 */
.split-btn-group {
  display: flex;
  height: 32px;
}

.split-btn-group .outlook-btn {
  border-radius: 0;
  margin: 0;
}

.split-btn-group .split-main {
  border-top-left-radius: 3px;
  border-bottom-left-radius: 3px;
  border-right: 1px solid rgba(255, 255, 255, 0.3);
  padding-right: 10px;
}

.split-btn-group .split-dropdown {
  border-top-right-radius: 3px;
  border-bottom-right-radius: 3px;
  min-width: 28px;
  padding: 0 6px;
  border-left: none;
}

.split-btn-group .split-dropdown .el-icon {
  font-size: 12px;
}

.split-btn-group .outlook-btn.primary:hover {
  background-color: #106ebe;
  border-color: #106ebe;
}

.outlook-btn .el-icon {
  font-size: 14px;
}

.outlook-btn span {
  font-size: 11px;
  line-height: 1;
  font-weight: 400;
  white-space: nowrap;
}

.dropdown-btn {
  position: relative;
}

.dropdown-btn .dropdown-arrow {
  position: absolute;
  right: 2px;
  bottom: 2px;
  font-size: 8px;
}

/* 分隔线 */
.divider {
  width: 1px;
  height: 24px;
  background-color: #d1d1d1;
  margin: 0 8px;
  align-self: center;
}

/* Outlook选择器 */
.outlook-select {
  width: 120px;
  height: 32px;
}

.outlook-select .el-input__wrapper {
  height: 32px;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 3px;
  transition: all 0.15s ease;
}

.outlook-select .el-input__inner {
  font-size: 11px;
  height: 30px;
  line-height: 30px;
}

.outlook-select:hover .el-input__wrapper {
  background-color: #f3f2f1;
  border-color: #c7c7c7;
}

/* 确保下拉菜单选项完整显示 */
.outlook-select .el-select-dropdown {
  min-width: 120px;
}

.outlook-select .el-select-dropdown__item {
  padding: 0 12px;
  white-space: nowrap;
}

/* 字段控制面板 */
.column-control-panel {
  padding: 10px;
  min-width: 220px;
}

.column-control-menu {
  padding: 5px 0;
  min-width: 220px;

  :deep(.el-dropdown-menu__item) {
    padding: 0;
    background: transparent;

    &:hover {
      background: transparent;
    }
  }
}

.panel-header {
  font-size: 14px;
  font-weight: 600;
  color: #323130;
  margin-bottom: 12px;
}

.panel-actions {
  display: flex;
  justify-content: center;

  padding: 5px 5px;

  .el-button {
    padding: 3px;
    font-size: 18px;
    color: inherit;
    width: 30px;
    height: 30px;
    min-width: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    transition: all 0.2s ease;
    border: 1px solid #e4e7ed;

    &:hover {
      background-color: rgba(64, 158, 255, 0.1);
      border-color: #409eff;
      transform: scale(1.08);
    }

    &.is-disabled {
      color: #c0c4cc;

      &:hover {
        color: #c0c4cc;
        background-color: transparent;
        transform: scale(1);
      }
    }

    &.reset-width-btn {
      color: #e6a23c;

      &:hover {
        color: #ebb563;
        background-color: rgba(230, 162, 60, 0.1);
      }
    }
  }
}

.column-section {
  padding: 0 12px;
  margin-bottom: 0;

  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  font-size: 12px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 8px;
  padding: 4px 0;
  letter-spacing: 0.5px;
}

.column-checkboxes {
  display: flex;
  flex-direction: column;
  gap: 6px;

  .el-checkbox {
    margin: 0;
    height: 28px;
    display: flex;
    align-items: center;

    :deep(.el-checkbox__label) {
      font-size: 13px;
      color: #323130;
      display: flex;
      align-items: center;
      width: 100%;
      gap: 6px;
    }
  }
}

.custom-column-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* 拖拽排序相关样式 */
.draggable-column-item {
  cursor: move;
  transition: background-color 0.2s;
  padding: 4px 8px;
  border-radius: 4px;

  &:hover {
    background-color: #f5f7fa;
  }
}

.drag-handle {
  display: inline-block;
  cursor: grab;
  color: #909399;
  font-size: 14px;
  margin-right: 4px;
  user-select: none;

  &:active {
    cursor: grabbing;
  }
}

.sortable-ghost {
  opacity: 0.5;
  background: #ecf5ff;
  border: 1px dashed #409eff;
}

/* 用户区域 */
.user-section {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 0 12px;
  border-left: 1px solid #dee2e6;
  min-width: 120px;
  height: 100%;
}

.user-dropdown {
  width: 100%;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  border-radius: 3px;
  cursor: pointer;
  transition: background-color 0.15s ease;
  width: 100%;
  height: 32px;
}

.user-info:hover {
  background-color: #f3f2f1;
}

.user-avatar {
  flex-shrink: 0;
}

.user-name {
  font-size: 12px;
  color: #323130;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 用户下拉菜单 */
.user-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid #edebe9;
}

.profile-info .name {
  font-size: 14px;
  font-weight: 600;
  color: #323130;
  margin-bottom: 2px;
}

.profile-info .email {
  font-size: 12px;
  color: #605e5c;
}

.gantt-container {
  flex: 1;
  padding: 3px;
  overflow: hidden;
  height: calc(100vh - 48px);
  /* 减去顶部工具栏的高度 */
}

.gantt-chart {
  height: 100%;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: auto;
  /* 允许滚动 */
}

/* 甘特图样式定制 */
:deep(.gantt_grid) {
  border-right: 1px solid #e4e7ed;
}

:deep(.gantt_grid_head_cell) {
  background: #f5f7fa;
  border-bottom: 2px solid #e4e7ed;
  font-weight: 600;
  color: #303133;
}

:deep(.gantt_cell) {
  border-right: 1px solid #e4e7ed;
  border-bottom: 1px solid #f0f0f0;
  padding: 4px 6px;
}

:deep(.gantt_row) {
  min-height: 28px;
}

/* 项目行背景 */
:deep(.gantt_project_row) {
  /* background: rgba(103, 194, 58, 0.05); */
  font-weight: 600;
}

:deep(.gantt_custom_red) {
  background: #ffebee;
  font-weight: 600;
}

:deep(.gantt_custom_yellow) {
  background: #fffde7;
  font-weight: 600;
}

:deep(.gantt_custom_green) {
  background: #e8f5e8;
  font-weight: 600;
}

:deep(.gantt_custom_blue) {
  background: #e3f2fd;
  font-weight: 600;
}

/* 任务文本增强 */
:deep(.gantt_task_text) {
  font-weight: 500;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.1);
}


/* 依赖线样式 */
:deep(.gantt_link_arrow) {
  border-color: #409eff;
}

:deep(.gantt_line_wrapper div) {
  background: #409eff;
  border-radius: 1px;
}

/* 时间刻度样式 */
:deep(.gantt_scale_line) {
  border-bottom: 2px solid #e4e7ed;
  background: linear-gradient(to bottom, #fafafa, #f5f7fa);
}

:deep(.gantt_scale_cell) {
  border-right: 1px solid #e4e7ed;
  font-weight: 600;
  color: #303133;
}

/* 网格增强 */
:deep(.gantt_task_bg) {
  background: repeating-linear-gradient(90deg,
      transparent,
      transparent 99px,
      rgba(0, 0, 0, 0.02) 100px);
}

/* 周末样式 - 时间轴列 */
:deep(.gantt_saturday) {
  background: rgba(255, 193, 7, 0.08) !important;
}

/* 周末样式 - 时间刻度头部 */
:deep(.gantt_scale_saturday) {
  background: linear-gradient(to bottom, #fff3cd, #ffeaa7) !important;
  color: #856404 !important;
  font-weight: 700;
}


/* 周末样式增强 - 任务背景区域 */
:deep(.gantt_task_bg.gantt_saturday) {
  background: repeating-linear-gradient(90deg,
      rgba(255, 193, 7, 0.05),
      rgba(255, 193, 7, 0.05) 99px,
      rgba(255, 193, 7, 0.15) 100px) !important;
}

/* Grid分割线拖拽手柄样式 */
:deep(.grid-resize-handle) {
  position: absolute;
  top: 0;
  right: -3px;
  width: 6px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  z-index: 1000;
  transition: background-color 0.2s ease;
  border-right: 1px solid transparent;
}


:deep(.grid-resize-handle::before) {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 2px;
  height: 20px;
  background-color: #dcdfe6;
  border-radius: 1px;
  transition: background-color 0.2s ease;
}

:deep(.grid-resize-handle:hover::before) {
  background-color: #409eff;
}

/* 拖拽时的视觉反馈 */
.gantt-container.grid-resizing {
  cursor: col-resize !important;
  user-select: none !important;
}

.gantt-container.grid-resizing * {
  cursor: col-resize !important;
}

.gantt-container.grid-resizing :deep(.gantt_grid) {
  border-right: 2px solid #409eff;
}

/* Grid最右边边框增强 */
:deep(.gantt_grid) {
  border-right: 1px solid #e4e7ed;
  transition: border-color 0.2s ease;
}

/* 拖拽排序样式 */
:deep(.gantt_row_drag) {
  background: rgba(64, 158, 255, 0.1);
  border: 1px dashed #409eff;
}

:deep(.gantt_row_drag_marker) {
  background: #409eff;
  height: 2px;
  border-radius: 1px;
}


/* 拖拽目标位置指示器 */
:deep(.gantt_drag_marker) {
  background: #409eff;
  height: 2px;
  border-radius: 1px;
  box-shadow: 0 1px 3px rgba(64, 158, 255, 0.3);
}

/* 拖拽时的鼠标样式 */
:deep(.gantt_grid_data) {
  cursor: grab;
}

:deep(.gantt_grid_data:active) {
  cursor: grabbing;
}

/* 拖拽时禁用文本选择 */
:deep(.gantt_row_drag) {
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}

/* 拖拽时的行高亮 */
:deep(.gantt_row.gantt_row_drag) {
  background: rgba(64, 158, 255, 0.15);
  border-left: 3px solid #409eff;
  transition: all 0.2s ease;
}

/* 拖拽预览样式 */
:deep(.gantt_drag_marker) {
  background: linear-gradient(90deg, #409eff, #66b1ff);
  height: 3px;
  border-radius: 2px;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.4);
  animation: dragMarkerPulse 1s infinite;
}

@keyframes dragMarkerPulse {

  0%,
  100% {
    opacity: 1;
    transform: scaleY(1);
  }

  50% {
    opacity: 0.8;
    transform: scaleY(1.2);
  }
}

/* 拖拽时的任务文本样式 */
:deep(.gantt_row_drag .gantt_cell) {
  color: #409eff;
  font-weight: 500;
}

/* 禁用拖拽时的样式 */
:deep(.gantt_grid_data.drag-disabled) {
  cursor: not-allowed;
}

:deep(.gantt_row.drag-disabled) {
  opacity: 0.6;
  pointer-events: none;
}


/* 个人中心对话框样式 */
.user-center-dialog {
  .el-dialog__body {
    padding: 0;
    max-height: 65vh;
    overflow: hidden;
  }

  .el-dialog {
    max-height: 75vh;
    overflow: hidden;
  }

  .el-dialog__header {
    padding: 16px 20px 12px;
  }

  .el-dialog__title {
    font-size: 16px;
    font-weight: 600;
  }
}

/* 背景色选择器样式 */
.background-color-selector {
  .current-task-info {
    margin-bottom: 20px;
    padding: 12px;
    background: #f5f7fa;
    border-radius: 6px;

    .task-label {
      color: #606266;
      font-size: 14px;
      margin-right: 8px;
    }

    .task-name {
      color: #303133;
      font-weight: 500;
      font-size: 14px;
    }
  }

  .color-options {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
  }

  .color-option {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    padding: 12px;
    border-radius: 8px;
    transition: all 0.2s ease;

    &:hover {
      background: #f5f7fa;
      transform: translateY(-2px);
    }

    .color-preview {
      width: 60px;
      height: 40px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
      position: relative;
      transition: all 0.2s ease;

      .color-dot {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 2px solid #ffffff;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      .clear-icon {
        font-size: 20px;
        color: #909399;
      }
    }

    .color-name {
      font-size: 12px;
      color: #606266;
      font-weight: 500;
    }

    &:hover .color-preview {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
  }
}

/* 右键菜单样式 */
.gantt-context-menu {
  position: fixed;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 8px;
  z-index: 1000;

  .context-menu-header {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 12px;
  }

  .context-menu-divider {
    height: 1px;
    background-color: #e4e7ed;
    margin: 8px 0;
  }

  .context-menu-section {
    margin-bottom: 16px;

    .context-menu-title {
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    .color-quick-select {
      display: flex;
      gap: 8px;

      .color-quick-option {
        cursor: pointer;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        transition: transform 0.2s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #e4e7ed;

        &:hover {
          transform: scale(1.1);
          border-color: #409eff;
          box-shadow: 0 2px 6px rgba(64, 158, 255, 0.3);
        }

        .color-indicator {
          width: 100%;
          height: 100%;
          border-radius: 3px;
        }

        .clear-quick-icon {
          font-size: 14px;
          color: #909399;
        }
      }
    }
  }

  .context-menu-item {
    display: flex;
    align-items: center;
    padding: 8px;
    cursor: pointer;
    transition: background-color 0.2s ease;

    &:hover {
      background-color: #f5f7fa;
    }

    .el-icon {
      margin-right: 8px;
    }

    .dropdown-item-text {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      justify-content: space-between;

      &::after {
        content: '›';
        font-size: 16px;
        color: #909399;
      }
    }

    .el-dropdown {
      width: 100%;

      :deep(.el-dropdown__caret-button) {
        display: none;
      }
    }
  }

  .danger {
    color: #f56c6c;
  }
}

:deep(.baseline) {
  position: absolute;
  border-radius: 2px;
  /* opacity: 0.7; */
  height: 4px;
  background: #ffd180;
  border: 1px solid rgb(255, 153, 0);
}
</style>
