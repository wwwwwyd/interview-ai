<script setup lang="ts">
import ArticleItem from '@/components/ArticleItem.vue'
import { getArticlesLikeAPI, type ArticleRowItem } from '@/apis/article'
import { ref, watch, onMounted, computed } from 'vue'
import { useArticleStore } from '@/stores/article'
import { setUserStorageItem } from '@/utils/storage'

const articleStore = useArticleStore()
const list = ref<ArticleRowItem[]>([])
const isLoading = ref(false)
const isFinished = ref(false)
const page = ref(1)
const showEmpty = computed(() => isFinished.value && list.value.length === 0)

// 监听喜欢状态变化，同步更新本地列表
watch(
  () => articleStore.likedArticles,
  (newLiked) => {
    // 过滤出仍然在喜欢列表中的文章
    list.value = list.value.filter((article) => newLiked.has(article.id))
  },
  { deep: true },
)

const getLikeList = async () => {
  // 记录本次请求的页码，避免并发请求时用错页码导致数据重复
  const requestPage = page.value
  // 获取喜欢列表API请求
  const res = await getArticlesLikeAPI({ page: requestPage })
  const newArticles = res.data.rows

  if (requestPage === 1) {
    // 第一页，替换数据
    list.value = newArticles
  } else {
    // 后续页，追加数据
    list.value.push(...newArticles)
  }

  // 如果是第一页数据，用服务器返回的数据更新本地喜欢状态
  if (requestPage === 1) {
    // 创建一个新的Set包含服务器返回的所有喜欢文章ID
    const serverLikedSet = new Set(newArticles.map((article) => article.id))
    // 用服务器数据替换本地状态
    articleStore.likedArticles = serverLikedSet
    // 保存到localStorage
    setUserStorageItem('likedArticles', JSON.stringify([...serverLikedSet]))
  } else {
    // 后续页，只添加新的喜欢文章ID
    newArticles.forEach((article) => {
      articleStore.likedArticles.add(article.id)
    })
    // 保存到localStorage
    setUserStorageItem('likedArticles', JSON.stringify([...articleStore.likedArticles]))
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

// 处理取消喜欢事件
const handleCancelLike = (articleId: string) => {
  // 从列表中移除取消喜欢的文章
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
  <div class="like-view">
    <van-nav-bar fixed title="我的喜欢" />
    <van-list
      v-model:loading="isLoading"
      :finished="isFinished"
      :finished-text="list.length > 0 ? '没有更多了' : ''"
      @load="getLikeList"
    >
      <ArticleItem
        v-for="item in list"
        :key="item.id"
        :article="item"
        :is-like-page="true"
        @cancel-like="handleCancelLike"
      />
    </van-list>
    <van-empty v-if="showEmpty" description="还没有喜欢的文章">
      <van-button round size="small" type="primary" to="/home">去逛逛</van-button>
    </van-empty>
  </div>
</template>

<style lang="scss" scoped>
.like-view {
  margin-top: 46px;
  min-height: calc(100vh - 46px);
  padding: 12px 0 70px;
  box-sizing: border-box;
  background-color: var(--app-bg);
}
</style>
