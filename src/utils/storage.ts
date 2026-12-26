// token 持久化存储的标识
const TOKEN_KEY = 'token'

// 存储 token
export const setStorageToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token)
}

// 获取 token
export const getStorageToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY)
}

// 判断 JWT 是否已过期；非 JWT 或无法解析时视为未过期，交由接口校验
export const isTokenExpired = (token: string): boolean => {
  try {
    const payload = token.split('.')[1]
    if (!payload) return false
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    const { exp } = JSON.parse(json)
    return typeof exp === 'number' && Date.now() >= exp * 1000
  } catch {
    return false
  }
}

// 移除 token
export const removeStorageToken = (): void => {
  localStorage.removeItem(TOKEN_KEY)
}

// 当前登录用户 id 的持久化标识
const USER_ID_KEY = 'currentUserId'

// 存储当前登录用户 id
export const setStorageUserId = (id: string): void => {
  localStorage.setItem(USER_ID_KEY, id)
}

// 获取当前登录用户 id
export const getStorageUserId = (): string | null => {
  return localStorage.getItem(USER_ID_KEY)
}

// 移除当前登录用户 id
export const removeStorageUserId = (): void => {
  localStorage.removeItem(USER_ID_KEY)
}

// 按用户隔离的本地存储键，避免同一浏览器切换账号后读到上一个账号的数据
export const getUserStorageKey = (key: string): string => {
  const userId = getStorageUserId()
  return userId ? `user_${userId}_${key}` : `guest_${key}`
}

// 读取当前用户的本地存储
export const getUserStorageItem = (key: string): string | null => {
  return localStorage.getItem(getUserStorageKey(key))
}

// 写入当前用户的本地存储
export const setUserStorageItem = (key: string, value: string): void => {
  localStorage.setItem(getUserStorageKey(key), value)
}

// 旧版本未按用户隔离的本地存储键（无法判断归属账号），升级后统一清理
const LEGACY_KEYS = ['browsingHistory', 'comments', 'likedArticles', 'collectedArticles', 'userAvatar']

export const cleanupLegacyStorage = (): void => {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))
  } catch (e) {
    console.error('Failed to clean legacy storage:', e)
  }
}
