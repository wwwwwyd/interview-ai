import { API_BASE_URL } from './request'

export const assetUrl = (path: string): string => {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

// 后端返回的官方默认头像所在图片站只支持 http，https 页面加载不了，改用本地保存的原图
const isBackendDefaultAvatar = (value: string): boolean => {
  if (!value.includes('teachoss.itheima.net')) return false
  try {
    return decodeURIComponent(value).includes('官方默认头像')
  } catch {
    return value.includes('%E5%AE%98%E6%96%B9%E9%BB%98%E8%AE%A4%E5%A4%B4%E5%83%8F')
  }
}

// 规范化接口返回的远程资源地址：补全相对路径，并把 http 升级为 https，避免 https 页面下被当作混合内容拦截
export const normalizeRemoteUrl = (url?: string | null): string => {
  const value = url?.trim()
  if (!value) return ''
  if (isBackendDefaultAvatar(value)) return assetUrl('/images/default-avatar.png')
  if (value.startsWith('//')) return `https:${value}`
  if (value.startsWith('http://')) return `https://${value.slice('http://'.length)}`
  if (value.startsWith('/')) return `${API_BASE_URL}${value}`
  return value
}
