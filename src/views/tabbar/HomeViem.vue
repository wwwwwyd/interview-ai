<script setup lang="ts">
import { getArticlesAPI, type ArticleRowItem } from '@/apis/article'
import { ref } from 'vue'
import ArticleItem from '@/components/ArticleItem.vue'
import router from '@/router/router'
import { useArticleStore } from '@/stores/article'
import { removeStorageToken, removeStorageUserId } from '@/utils/storage'

defineOptions({ name: 'HomeView' })

// 防抖函数
function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn(...args)
      timer = null
    }, delay)
  }
}

const list = ref<ArticleRowItem[]>([])
const isLoading = ref(false)
const isFinished = ref(false)
const isError = ref(false)
const current = ref(1)
const sorter = ref<'weight_desc' | undefined>('weight_desc') // 排序字段，推荐传 'weight_desc' 最新：不传
const searchKey = ref('') // 搜索关键词

const changeSorter = async (value: typeof sorter.value) => {
  sorter.value = value // 修改排序条件
  // 重置页码
  current.value = 1
  // 重置结束状态
  isFinished.value = false
  // 重置加载状态，避免重复触发
  isLoading.value = true
  // 根据新的排序字段，重新获取文章列表
  await getArticles()
}

// 处理搜索事件
const handleSearch = async () => {
  // 重置页码
  current.value = 1
  // 重置结束状态
  isFinished.value = false
  // 重置加载状态
  isLoading.value = true
  // 根据搜索关键词重新获取文章列表
  await getArticles()
}

// 防抖处理的搜索函数
const debouncedSearch = debounce(handleSearch, 300)

const getArticles = async () => {
  // 记录本次请求的页码，避免并发请求时用错页码导致数据重复
  const requestPage = current.value
  console.log('当前页码:', requestPage)
  try {
    isError.value = false
    const res = await getArticlesAPI({
      current: requestPage, // 当前页码
      pageSize: 10, // 每页数量
      sorter: sorter.value, // 排序字段
      keyWord: searchKey.value, // 搜索关键词
    })

    const articles = res.data.rows

    if (requestPage === 1) {
      list.value = articles
    } else {
      list.value.push(...articles)
    }
    current.value = requestPage + 1
    if (current.value > res.data.pageTotal) {
      isFinished.value = true
    }
  } catch (error) {
    // token 被后端判无效（如过期、在别处重新登录）时清理登录态并回到登录页
    if ((error as { response?: { status?: number } })?.response?.status === 401) {
      removeStorageToken()
      removeStorageUserId()
      useArticleStore().loadUserData()
      router.replace('/login')
      return
    }
    // 其他失败（如网络异常）显示错误提示，点击可重试
    isError.value = true
  } finally {
    isLoading.value = false
  }
}
// 首次数据由 van-list 自动触发加载，避免与 onMounted 手动请求并发导致重复
</script>

<template>
  <div class="home-view">
    <!-- 顶部导航栏 -->
    <nav class="my-nav van-hairline--bottom">
      <a
        @click="changeSorter('weight_desc')"
        :class="{ active: sorter === 'weight_desc' }"
        href="javascript:;"
      >
        推荐
      </a>
      <a
        @click="changeSorter(undefined)"
        :class="{ active: sorter === undefined }"
        href="javascript:;"
      >
        最新
      </a>
      <div class="search-container">
        <van-search
          v-model="searchKey"
          placeholder="搜索文章"
          shape="round"
          size="small"
          @search="handleSearch"
          @input="debouncedSearch"
          @clear="handleSearch"
        />
      </div>
      <div class="logo">
        <h1 class="logo-text">面经</h1>
      </div>
    </nav>

    <!-- 文章列表 -->
    <van-list
      class="article-list"
      v-model:loading="isLoading"
      v-model:error="isError"
      :finished="isFinished"
      @load="getArticles"
      error-text="加载失败，点击重试"
      finished-text="没有更多了"
    >
      <!-- 文章列表项 -->
      <ArticleItem v-for="item in list" :key="item.id" :article="item" />
    </van-list>
  </div>
</template>

<style lang="scss">
.home-view {
  margin-bottom: 50px;
  margin-top: 44px;
  .my-nav {
    height: 44px;
    position: fixed;
    left: 0;
    top: 0;
    width: 100%;
    z-index: 999;
    background: #ffffff;
    display: flex;
    align-items: center;
    > a {
      color: #646566;
      font-size: 14px;
      line-height: 44px;
      margin-left: 20px;
      position: relative;
      transition: all 0.3s;
      &::after {
        content: '';
        position: absolute;
        left: 50%;
        transform: translateX(-50%);
        bottom: 0;
        width: 0;
        height: 2px;
        background: #323233;
        transition: all 0.3s;
      }
      &.active {
        color: #323233;
        &::after {
          width: 14px;
        }
      }
    }
    .search-container {
      flex: 1;
      padding: 0 10px;
      display: flex;
      align-items: center;
      .van-search {
        --van-search-background: #f7f8fa;
        --van-search-text-color: #323233;
      }
    }

    .logo {
      display: flex;
      .logo-text {
        font-size: 18px;
        font-weight: bold;
        color: var(--van-primary-color);
        margin-right: 16px;
        line-height: 44px;
      }
    }
  }
}
</style>
