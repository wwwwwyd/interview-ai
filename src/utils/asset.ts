import { API_BASE_URL } from './request'

export const assetUrl = (path: string): string => {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

// 规范化接口返回的远程资源地址：补全相对路径，并把 http 升级为 https，避免 https 页面下被当作混合内容拦截
export const normalizeRemoteUrl = (url?: string | null): string => {
  const value = url?.trim()
  if (!value) return ''
  if (value.startsWith('//')) return `https:${value}`
  if (value.startsWith('http://')) return `https://${value.slice('http://'.length)}`
  if (value.startsWith('/')) return `${API_BASE_URL}${value}`
  return value
}
