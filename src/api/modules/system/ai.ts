import request from '@/utils/http'
import type { ListResponse, DataResponse } from '@/utils/http'

export interface AIConfig {
  id: number
  provider: string
  name: string
  apiKey?: string
  apiKeyMasked?: string
  apiUrl: string
  model: string
  temperature: number
  maxTokens: number
  timeout: number
  isDefault: string
  status: string
  remark: string
  createdAt: string
  updatedAt: string
}

export interface AIProvider {
  value: string
  label: string
  defaultUrl: string
}

export interface AIConfigForm {
  provider: string
  name: string
  apiKey: string
  apiUrl?: string
  model?: string
  temperature?: number
  maxTokens?: number
  timeout?: number
  isDefault?: string
  status?: string
  remark?: string
}

export const aiApi = {
  // 获取AI提供商列表
  getProviders() {
    return request.get<DataResponse<AIProvider[]>>('/ai/providers')
  },

  // 获取AI配置列表
  getConfigs(params?: { page?: number; limit?: number; keyword?: string; provider?: string }) {
    return request.get<ListResponse<AIConfig>>('/ai/configs', { params })
  },

  // 获取单个AI配置
  getConfig(id: number) {
    return request.get<DataResponse<AIConfig>>(`/ai/configs/${id}`)
  },

  // 创建AI配置
  createConfig(data: AIConfigForm) {
    return request.post<DataResponse<{ message: string; id: number }>>('/ai/configs', data)
  },

  // 更新AI配置
  updateConfig(id: number, data: Partial<AIConfigForm>) {
    return request.put<DataResponse<{ message: string }>>(`/ai/configs/${id}`, data)
  },

  // 删除AI配置
  deleteConfig(id: number) {
    return request.delete<DataResponse<{ message: string }>>(`/ai/configs/${id}`)
  },

  // 批量删除AI配置
  batchDeleteConfig(ids: number[]) {
    return request.delete<DataResponse<{ message: string }>>(`/ai/configs/batch/${ids.join(',')}`)
  },

  // 获取默认AI配置（公开接口）
  getDefaultConfig() {
    return request.get<DataResponse<AIConfig>>('/ai/configs/default/public')
  },

  // 测试AI配置连接
  testConfig(id: number) {
    return request.post<DataResponse<{ message: string; provider: string }>>(`/ai/configs/${id}/test`, {}, {
      timeout: 60000
    })
  },

  // AI生成摘要
  generateExcerpt(data: { content: string; maxLength?: number }) {
    return request.post<DataResponse<{ excerpt: string; provider: string; model: string }>>('/ai/generate-excerpt', data, {
      timeout: 60000
    })
  },

}
