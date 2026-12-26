<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import { useArticleStore } from '@/stores/article'
import { showConfirmDialog, showToast } from 'vant'

const articleStore = useArticleStore()

// 删除单条浏览历史
const handleRemoveHistory = (articleId: string) => {
  articleStore.removeFromHistory(articleId)
}

// 清空浏览历史
const handleClearHistory = async () => {
  try {
    await showConfirmDialog({
      title: '清空浏览历史',
      message: '确定要清空所有浏览历史吗？',
      confirmButtonText: '清空',
      cancelButtonText: '取消',
    })
    articleStore.clearHistory()
    showToast('已清空浏览历史')
  } catch {
    // 取消操作，不做任何处理
  }
}
</script>

<template>
  <div class="history-view">
    <van-nav-bar
      fixed
      title="浏览历史"
      :right-text="articleStore.browsingHistory.length > 0 ? '清空' : ''"
      @click-right="handleClearHistory"
    />
    <div v-if="articleStore.browsingHistory.length > 0" class="history-list">
      <ArticleItem
        v-for="item in articleStore.browsingHistory"
        :key="item.id"
        :article="item"
        :is-history-page="true"
        @remove-history="handleRemoveHistory"
      />
    </div>
    <van-empty v-else image="search" description="暂无浏览记录" />
  </div>
</template>

<style lang="scss" scoped>
.history-view {
  margin-top: 46px;
  padding-bottom: 60px;
}
</style>
