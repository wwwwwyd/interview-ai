<script setup lang="ts">
import { useThemeStore } from '@/stores/theme'

const themeStore = useThemeStore()
themeStore.applyTheme()
</script>

<template>
  <router-view v-slot="{ Component }">
    <!-- 缓存布局页（含首页列表），从文章详情返回时保留滚动位置和已加载数据 -->
    <keep-alive include="LayoutView">
      <component :is="Component" />
    </keep-alive>
  </router-view>
</template>

<style>
:root:root {
  --van-primary-color: #fa6d1d;
}
</style>
