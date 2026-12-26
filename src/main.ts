// 从Vue库中导入createApp函数，用于创建Vue应用实例
import { createApp } from 'vue'
// 从Pinia库中导入createPinia函数，用于创建状态管理实例
import { createPinia } from 'pinia'

import vant from 'vant'
import 'vant/lib/index.css'
import './styles/theme.css'

// 导入根组件App
import App from './App.vue'
// 导入路由配置
import router from './router/router'
import { cleanupLegacyStorage } from './utils/storage'

// 清理旧版本未按用户隔离的本地数据
cleanupLegacyStorage()

// 导入vant组件库的toast样式
import 'vant/lib/toast/style'

// 创建Vue应用实例，并将根组件App作为参数传递
const app = createApp(App)

// 安装Pinia状态管理插件
app.use(createPinia())
// 安装Vue Router路由插件
app.use(router)
// 安装vant组件库
app.use(vant)

// 将Vue应用实例挂载到DOM中的#app元素上
app.mount('#app')
