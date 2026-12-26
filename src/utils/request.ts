/* 封装axios用于发送请求 */
import axios from 'axios'
import { showFailToast } from 'vant'
import { getStorageToken } from './storage'

// 后端接口根地址
export const API_BASE_URL = 'https://interview-api-t.itheima.net'

// 创建一个新的axios实例
const request = axios.create({
  baseURL: `${API_BASE_URL}/`,
  timeout: 20000,
})

// 添加请求拦截器
request.interceptors.request.use(
  function (config) {
    // 在发送请求之前做些什么
    const token = getStorageToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  function (error) {
    // 对请求错误做些什么
    return Promise.reject(error)
  },
)

// 添加响应拦截器
request.interceptors.response.use(
  function (response) {
    // 对响应数据做点什么
    return response.data
  },
  function (error) {
    // 对响应错误做点什么
    if (error.response?.data?.message) {
      showFailToast(error.response.data.message)
    } else if (error.message) {
      showFailToast(error.message)
    } else {
      showFailToast('网络请求失败，请稍后重试')
    }
    return Promise.reject(error)
  },
)

export default request
