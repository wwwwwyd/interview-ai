import request from '@/utils/request'

// 通用服务响应类型
export interface ServiceResponse<T> {
  code: number
  message: string
  data: T
}

// 文章行项目类型
export interface ArticleRowItem {
  id: string
  title: string
  stem: string
  content: string
  createdAt: string
  updatedAt: string
  avatar: string
  creator: string
  likeCount: number
  views: number
  commentCount?: number
}

// 评论类型
export interface CommentItem {
  id: string
  articleId: string
  content: string
  creator: string
  avatar: string
  createdAt: string
}

// 文章列表参数
interface ArticlesParams {
  current?: number

  keyWord?: string

  pageSize?: number

  sorter?: string

  stem?: string
}

export const getArticlesAPI = (params: ArticlesParams) => {
  return request.get('/h5/interview/query', {
    params: {
      current: params.current, // 当前页
      pageSize: params.pageSize, // 每页条数
      sorter: params.sorter, // 排序字段
      keyWord: params.keyWord, // 搜索关键词
    },
  })
}
export interface OptListParams {
  page?: number
  pageSize?: number
  optType?: number
}

export interface OptListResponse {
  rows: ArticleRowItem[]
  pageTotal: number
  total: number
}

// 获取收藏列表
export const getArticlesCollectAPI = (
  params: OptListParams,
): Promise<ServiceResponse<OptListResponse>> => {
  return request.get('/h5/interview/opt/list', {
    params: {
      page: params.page || 1, // 当前页
      pageSize: params.pageSize || 5, // 每页条数
      optType: 2, // 操作类型：1->点赞，2->收藏
    },
  })
}
// 获取我的喜欢
export const getArticlesLikeAPI = (
  params: OptListParams,
): Promise<ServiceResponse<OptListResponse>> => {
  return request.get('/h5/interview/opt/list', {
    params: {
      page: params.page, // 当前页
      pageSize: params.pageSize || 5, // 可选
      optType: 1, // 表示喜欢
    },
  })
}

// 添加喜欢
export const addArticleLikeAPI = (articleId: string) => {
  return request.post('/h5/interview/opt', {
    id: articleId,
    optType: 1, // 表示喜欢
  })
}

// 取消喜欢
export const cancelArticleLikeAPI = (articleId: string) => {
  return request.post('/h5/interview/opt', {
    id: articleId,
    optType: 1, // 表示喜欢
  })
}

// 添加收藏
export const addArticleCollectAPI = (articleId: string) => {
  return request.post('/h5/interview/opt', {
    id: articleId,
    optType: 2, // 表示收藏
  })
}

// 取消收藏
export const cancelArticleCollectAPI = (articleId: string) => {
  return request.post('/h5/interview/opt', {
    id: articleId,
    optType: 2, // 表示收藏
  })
}

// 发布文章参数
export interface PublishArticleParams {
  title: string
  stem: string
  content: string
}

// 发布文章
export const publishArticleAPI = (params: PublishArticleParams) => {
  return request.post('/h5/interview/publish', params)
}
