import request from '@/utils/http'

export interface Cover {
  id: number
  name: string
  url: string
  description?: string
  sortOrder: number
  status: 'active' | 'disabled'
  createdAt: string
  updatedAt: string
}

export interface CoverListParams {
  page?: number
  limit?: number
  status?: 'all' | 'active' | 'disabled'
  search?: string
}

export interface CreateCoverData {
  name: string
  url: string
  description?: string
  sortOrder?: number
  status?: 'active' | 'disabled'
}

export interface UpdateCoverData {
  name?: string
  url?: string
  description?: string
  sortOrder?: number
  status?: 'active' | 'disabled'
}

export const coverApi = {
  // 获取封面列表
  getList(params: CoverListParams = {}) {
    return request.get<{
      success: boolean
      data: Cover[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
      }
    }>('/covers', { params })
  },

  // 获取所有启用的封面
  getActiveCovers() {
    return request.get<Cover[]>('/covers/active')
  },

  // 获取随机封面
  getRandomCover() {
    return request.get<Cover>('/covers/random')
  },

  // 获取封面详情
  getById(id: number) {
    return request.get<Cover>(`/covers/${id}`)
  },

  // 创建封面
  create(data: CreateCoverData) {
    return request.post<{ id: number }>('/covers', data)
  },

  // 更新封面
  update(id: number, data: UpdateCoverData) {
    return request.put(`/covers/${id}`, data)
  },

  // 删除封面
  delete(id: number) {
    return request.delete(`/covers/${id}`)
  },

  // 批量删除封面
  batchDelete(ids: number[]) {
    return request.post('/covers/batch-delete', { ids })
  }
}
