<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import { getArticlesCollectAPI, type ArticleRowItem } from '@/apis/article'
import { ref, watch, onMounted, computed } from 'vue'
import { useArticleStore } from '@/stores/article'
import { setUserStorageItem } from '@/utils/storage'

const articleStore = useArticleStore()
const list = ref<ArticleRowItem[]>([])
const isLoading = ref(false)
const isFinished = ref(false)
const page = ref(1)
const showEmpty = computed(() => isFinished.value && list.value.length === 0)

// 监听收藏状态变化，同步更新本地列表
watch(
  () => articleStore.collectedArticles,
  (newCollected) => {
    // 过滤出仍然在收藏列表中的文章
    list.value = list.value.filter((article) => newCollected.has(article.id))
  },
  { deep: true },
)

const getCollectList = async () => {
  // 记录本次请求的页码，避免并发请求时用错页码导致数据重复
  const requestPage = page.value
  // 获取收藏列表API请求
  const res = await getArticlesCollectAPI({ page: requestPage })
  const newArticles = res.data.rows

  if (requestPage === 1) {
    // 第一页，替换数据
    list.value = newArticles
  } else {
    // 后续页，追加数据
    list.value.push(...newArticles)
  }

  // 如果是第一页数据，用服务器返回的数据更新本地收藏状态
  if (requestPage === 1) {
    // 创建一个新的Set包含服务器返回的所有收藏文章ID
    const serverCollectedSet = new Set(newArticles.map((article) => article.id))
    // 用服务器数据替换本地状态
    articleStore.collectedArticles = serverCollectedSet
    // 保存到localStorage
    setUserStorageItem('collectedArticles', JSON.stringify([...serverCollectedSet]))
  } else {
    // 后续页，只添加新的收藏文章ID
    newArticles.forEach((article) => {
      articleStore.collectedArticles.add(article.id)
    })
    // 保存到localStorage
    setUserStorageItem('collectedArticles', JSON.stringify([...articleStore.collectedArticles]))
  }

  // 更新加载状态
  isLoading.value = false
  // 更新页码
  page.value = requestPage + 1
  // 更新是否加载完成
  if (page.value > res.data.pageTotal) {
    isFinished.value = true
  }
}

// 处理取消收藏事件
const handleCancelCollect = (articleId: string) => {
  // 从列表中移除取消收藏的文章
  list.value = list.value.filter((item) => item.id !== articleId)
}

// 组件挂载时重置状态，首次数据由 van-list 自动触发加载
onMounted(() => {
  // 重置页码为1
  page.value = 1
  // 重置加载状态
  isLoading.value = false
  isFinished.value = false
  // 重置列表数据
  list.value = []
})
</script>

<template>
  <div class="collect-view">
    <van-nav-bar fixed title="我的收藏" />
    <van-list
      v-model:loading="isLoading"
      :finished="isFinished"
      :finished-text="list.length > 0 ? '没有更多了' : ''"
      @load="getCollectList"
    >
      <ArticleItem
        v-for="item in list"
        :key="item.id"
        :article="item"
        :is-collect-page="true"
        @cancel-collect="handleCancelCollect"
      />
    </van-list>
    <van-empty v-if="showEmpty" description="还没有收藏的文章">
      <van-button round size="small" type="primary" to="/home">去逛逛</van-button>
    </van-empty>
  </div>
</template>

<style lang="scss" scoped>
.collect-view {
  margin-top: 46px;
  min-height: calc(100vh - 46px);
  padding: 12px 0 70px;
  box-sizing: border-box;
  background-color: var(--app-bg);
}
</style>
