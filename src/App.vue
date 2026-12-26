<script setup lang="ts">
import { useThemeStore } from '@/stores/theme'

const themeStore = useThemeStore()
themeStore.applyTheme()
</script>

<template>
  <router-view></router-view>
</template>

<style>
:root:root {
  --van-primary-color: #fa6d1d;
}
</style>
