import { defineStore } from 'pinia'
import { type ArticleRowItem, type CommentItem } from '@/apis/article'
import { getUserStorageItem, setUserStorageItem } from '@/utils/storage'

// 从localStorage加载持久化的状态
const loadFromStorage = (key: string, defaultValue: Set<string>): Set<string> => {
  try {
    const saved = getUserStorageItem(key)
    if (saved) {
      return new Set(JSON.parse(saved))
    }
  } catch (e) {
    console.error('Failed to load from localStorage:', e)
  }
  return defaultValue
}

// 保存状态到localStorage
const saveToStorage = (key: string, value: Set<string>): void => {
  try {
    setUserStorageItem(key, JSON.stringify([...value]))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

// 从localStorage加载浏览历史
const loadHistoryFromStorage = (): ArticleRowItem[] => {
  try {
    const saved = getUserStorageItem('browsingHistory')
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (e) {
    console.error('Failed to load browsing history from localStorage:', e)
  }
  return []
}

// 保存浏览历史到localStorage
const saveHistoryToStorage = (history: ArticleRowItem[]): void => {
  try {
    setUserStorageItem('browsingHistory', JSON.stringify(history))
  } catch (e) {
    console.error('Failed to save browsing history to localStorage:', e)
  }
}

// 浏览历史最多保留条数
const MAX_HISTORY_LENGTH = 50

// 从localStorage加载评论
const loadCommentsFromStorage = (): CommentItem[] => {
  try {
    const saved = getUserStorageItem('comments')
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (e) {
    console.error('Failed to load comments from localStorage:', e)
  }
  return []
}

// 保存评论到localStorage
const saveCommentsToStorage = (comments: CommentItem[]): void => {
  try {
    setUserStorageItem('comments', JSON.stringify(comments))
  } catch (e) {
    console.error('Failed to save comments to localStorage:', e)
  }
}

export const useArticleStore = defineStore('article', {
  state: () => ({
    currentArticle: null as ArticleRowItem | null,
    // 评论列表（从localStorage加载）
    comments: loadCommentsFromStorage(),
    // 浏览历史（从localStorage加载）
    browsingHistory: loadHistoryFromStorage(),
    // 喜欢的文章ID列表（从localStorage加载）
    likedArticles: loadFromStorage('likedArticles', new Set<string>()),
    // 收藏的文章ID列表（从localStorage加载）
    collectedArticles: loadFromStorage('collectedArticles', new Set<string>()),
    // 文章列表相关状态
    articleList: [] as ArticleRowItem[],
    currentPage: 1,
    isLoading: false,
    isFinished: false,
    sorter: 'weight_desc' as 'weight_desc' | undefined,
    searchKey: '',
  }),

  actions: {
    // 按当前登录用户重新加载本地数据（登录、切换账号或退出时调用）
    loadUserData() {
      this.currentArticle = null
      this.comments = loadCommentsFromStorage()
      this.browsingHistory = loadHistoryFromStorage()
      this.likedArticles = loadFromStorage('likedArticles', new Set<string>())
      this.collectedArticles = loadFromStorage('collectedArticles', new Set<string>())
    },
    setCurrentArticle(article: ArticleRowItem) {
      this.currentArticle = article
    },
    clearCurrentArticle() {
      this.currentArticle = null
    },
    // 添加评论并持久化到localStorage
    addComment(comment: CommentItem) {
      this.comments.push(comment)
      saveCommentsToStorage(this.comments)
      // 更新对应文章的评论数量
      if (this.currentArticle && this.currentArticle.id === comment.articleId) {
        this.currentArticle.commentCount = (this.currentArticle.commentCount || 0) + 1
      }
    },
    // 获取文章的评论列表
    getCommentsByArticleId(articleId: string) {
      return this.comments.filter((comment) => comment.articleId === articleId)
    },
    // 更新评论作者信息（把旧数据中占位的“当前用户”替换为真实用户信息）
    updateCommentAuthor(oldCreator: string, newCreator: string, newAvatar: string) {
      let changed = false
      this.comments = this.comments.map((comment) => {
        if (comment.creator === oldCreator) {
          changed = true
          return { ...comment, creator: newCreator, avatar: newAvatar }
        }
        return comment
      })
      if (changed) {
        saveCommentsToStorage(this.comments)
      }
    },
    // 记录浏览历史：最近浏览排最前，同一篇文章只保留一条
    addToHistory(article: ArticleRowItem) {
      const record: ArticleRowItem = { ...article }
      const rest = this.browsingHistory.filter((item) => item.id !== record.id)
      this.browsingHistory = [record, ...rest].slice(0, MAX_HISTORY_LENGTH)
      saveHistoryToStorage(this.browsingHistory)
    },
    // 删除单条浏览历史
    removeFromHistory(articleId: string) {
      this.browsingHistory = this.browsingHistory.filter((item) => item.id !== articleId)
      saveHistoryToStorage(this.browsingHistory)
    },
    // 清空浏览历史
    clearHistory() {
      this.browsingHistory = []
      saveHistoryToStorage(this.browsingHistory)
    },
    // 切换喜欢状态
    toggleLike(articleId: string) {
      const newLikedArticles = new Set(this.likedArticles)
      if (newLikedArticles.has(articleId)) {
        newLikedArticles.delete(articleId)
        this.likedArticles = newLikedArticles
        saveToStorage('likedArticles', this.likedArticles)
        return false // 已取消喜欢
      } else {
        newLikedArticles.add(articleId)
        this.likedArticles = newLikedArticles
        saveToStorage('likedArticles', this.likedArticles)
        return true // 已添加喜欢
      }
    },
    // 切换收藏状态
    toggleCollect(articleId: string) {
      const newCollectedArticles = new Set(this.collectedArticles)
      if (newCollectedArticles.has(articleId)) {
        newCollectedArticles.delete(articleId)
        this.collectedArticles = newCollectedArticles
        saveToStorage('collectedArticles', this.collectedArticles)
        return false // 已取消收藏
      } else {
        newCollectedArticles.add(articleId)
        this.collectedArticles = newCollectedArticles
        saveToStorage('collectedArticles', this.collectedArticles)
        return true // 已添加收藏
      }
    },
    // 检查文章是否已喜欢
    isArticleLiked(articleId: string) {
      return this.likedArticles.has(articleId)
    },
    // 检查文章是否已收藏
    isArticleCollected(articleId: string) {
      return this.collectedArticles.has(articleId)
    },

    // 重置文章列表状态
    resetArticleList() {
      this.articleList = []
      this.currentPage = 1
      this.isLoading = false
      this.isFinished = false
    },

    // 设置排序方式
    setSorter(value: 'weight_desc' | undefined) {
      this.sorter = value
      this.resetArticleList()
    },

    // 设置搜索关键词
    setSearchKey(key: string) {
      this.searchKey = key
      this.resetArticleList()
    },

    // 在列表顶部添加新文章
    addArticleToList(article: ArticleRowItem) {
      this.articleList.unshift(article)
    },

    // 更新文章列表
    updateArticleList(articles: ArticleRowItem[], isAppend: boolean = false) {
      if (isAppend) {
        this.articleList.push(...articles)
      } else {
        this.articleList = articles
      }
      this.currentPage++
    },

    // 设置加载状态
    setLoading(loading: boolean) {
      this.isLoading = loading
    },

    // 设置结束状态
    setFinished(finished: boolean) {
      this.isFinished = finished
    },
  },
})
