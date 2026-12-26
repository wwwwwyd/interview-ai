import { defineStore } from 'pinia'

const THEME_KEY = 'themeMode'

export const useThemeStore = defineStore('theme', {
  state: () => ({
    dark: localStorage.getItem(THEME_KEY) === 'dark',
  }),
  actions: {
    // 把主题状态同步到根节点：dark 供自定义样式使用，van-theme-dark 供 Vant 组件使用
    applyTheme() {
      document.documentElement.classList.toggle('van-theme-dark', this.dark)
      document.documentElement.classList.toggle('dark', this.dark)
    },
    setDark(value: boolean) {
      this.dark = value
      localStorage.setItem(THEME_KEY, value ? 'dark' : 'light')
      this.applyTheme()
    },
  },
})
