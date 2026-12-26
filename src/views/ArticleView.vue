<template>
  <div class="article-view">
    <!-- 顶部导航栏 -->
    <van-nav-bar title="文章详情" left-text="返回" left-arrow @click-left="handleBack" />

    <!-- 文章详情内容 -->
    <div class="article-content" v-if="article">
      <!-- 文章标题 -->
      <h1 class="article-title">{{ article.stem }}</h1>

      <!-- 作者信息 -->
      <div class="author-info">
        <van-image
          v-if="authorAvatarSrc"
          class="author-avatar"
          round
          width="40"
          height="40"
          :src="authorAvatarSrc"
        >
          <template #error>
            <div class="author-avatar-fallback">{{ authorAvatarText }}</div>
          </template>
        </van-image>
        <div v-else class="author-avatar author-avatar-fallback">{{ authorAvatarText }}</div>
        <span class="author-name">{{ article.creator }}</span>
        <span class="publish-time">{{ article.createdAt }}</span>
      </div>

      <!-- 文章内容 -->
      <div class="article-body" v-html="article.content"></div>

      <!-- 文章统计信息 -->
      <div class="article-stats">
        <span>点赞 {{ article.likeCount }}</span>
        <span>浏览 {{ article.views }}</span>
        <span>评论 {{ article.commentCount || 0 }}</span>
      </div>

      <!-- 评论区域 -->
      <div class="comment-section" ref="commentSectionRef">
        <!-- 评论标题 -->
        <div class="comment-header">
          <h3>评论</h3>
        </div>

        <!-- 评论输入区域 -->
        <div class="comment-input-area" v-if="showCommentInput">
          <div class="comment-editor">
            <textarea
              ref="commentTextareaRef"
              v-model="commentContent"
              placeholder="写下你的评论…"
              class="comment-textarea"
              rows="3"
              maxlength="200"
            ></textarea>
            <div class="comment-actions">
              <span class="comment-count">{{ commentContent.length }}/200</span>
              <div class="comment-buttons">
                <button type="button" class="btn-cancel" @click="cancelComment">取消</button>
                <button
                  type="button"
                  class="btn-submit"
                  :disabled="submittingComment || !commentContent.trim()"
                  @click="handleSubmitComment"
                >
                  发布
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 评论列表 -->
        <div class="comment-list" v-if="comments.length > 0">
          <div class="comment-item" v-for="comment in comments" :key="comment.id">
            <van-image class="comment-avatar" round width="40" height="40" :src="comment.avatar">
              <template #error>
                <div class="comment-avatar-fallback">{{ (comment.creator || '用').slice(0, 1) }}</div>
              </template>
            </van-image>
            <div class="comment-content">
              <div class="comment-meta">
                <span class="comment-author">{{ comment.creator }}</span>
                <span class="comment-time">{{ comment.createdAt }}</span>
              </div>
              <div class="comment-text">{{ comment.content }}</div>
            </div>
          </div>
        </div>

        <!-- 暂无评论 -->
        <div class="no-comments" v-else>
          <van-icon name="comment-o" size="48" color="#ccc" />
          <p>暂无评论，快来发表你的看法吧~</p>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-else class="loading">
      <van-loading type="spinner" color="#1989fa" />
      <span>加载中...</span>
    </div>

    <!-- 底部操作栏 -->
    <div class="action-bar" v-if="article">
      <div class="comment-trigger" @click="openCommentInput">
        <van-icon name="edit" size="18" />
        <span>写评论…</span>
      </div>
      <div class="action-item like-action" :class="{ active: isLiked }" @click="handleLike">
        <van-icon :name="isLiked ? 'good-job' : 'good-job-o'" size="22" />
        <span>{{ article.likeCount }}</span>
      </div>
      <div class="action-item collect-action" :class="{ active: isCollected }" @click="handleCollect">
        <van-icon :name="isCollected ? 'star' : 'star-o'" size="22" />
        <span>{{ isCollected ? '已收藏' : '收藏' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  type ArticleRowItem,
  addArticleLikeAPI,
  addArticleCollectAPI,
  cancelArticleLikeAPI,
  cancelArticleCollectAPI,
  type CommentItem,
} from '@/apis/article'
import { showFailToast, showSuccessToast } from 'vant'
import { useArticleStore } from '@/stores/article'
import { getUserProfileAPI, type UserProfile } from '@/apis/user'
import { getUserStorageItem } from '@/utils/storage'
import { assetUrl, normalizeRemoteUrl } from '@/utils/asset'

// 响应式数据
const article = ref<ArticleRowItem | null>(null)
const router = useRouter()
const articleStore = useArticleStore()

// 当前登录用户信息（发表评论时显示真实用户名和头像）
const userProfile = ref<UserProfile | null>(null)

const fetchUserProfile = async () => {
  try {
    const res = await getUserProfileAPI()
    userProfile.value = res.data
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 头像与「我的」页面保持一致：优先使用本地更换过的头像，否则用默认头像
const getAuthorFromProfile = (profile: UserProfile) => ({
  creator: profile.name || profile.username,
  avatar: getUserStorageItem('userAvatar') || assetUrl('/images/wyd.jpg'),
})

// 评论相关数据
const showCommentInput = ref(false)
const commentContent = ref('')
const comments = ref<CommentItem[]>([])
const submittingComment = ref(false)
const commentSectionRef = ref<HTMLElement | null>(null)
const commentTextareaRef = ref<HTMLTextAreaElement | null>(null)

// 点赞、收藏状态
const isLiked = computed(() => articleStore.isArticleLiked(article.value?.id || ''))
const isCollected = computed(() => articleStore.isArticleCollected(article.value?.id || ''))

// 作者头像地址与失败兜底文案
const authorAvatarSrc = computed(() => normalizeRemoteUrl(article.value?.avatar))
const authorAvatarText = computed(() => (article.value?.creator || '面').slice(0, 1))

// 点击底部「写评论」展开输入框并滚动定位
const openCommentInput = () => {
  showCommentInput.value = true
  nextTick(() => {
    commentSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    commentTextareaRef.value?.focus()
  })
}

// 取消评论输入并清空内容
const cancelComment = () => {
  showCommentInput.value = false
  commentContent.value = ''
}

// 示例评论数据（后端没有评论接口，评论保存在本地）
const mockComments: CommentItem[] = [
  {
    id: '1',
    articleId: '44156',
    content: '这篇文章写得很好，对我很有帮助！',
    creator: '张三',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    createdAt: '2025-12-27 14:30:00',
  },
  {
    id: '2',
    articleId: '44156',
    content: '感谢分享，学到了很多新知识。',
    creator: '李四',
    avatar: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png',
    createdAt: '2025-12-27 15:15:00',
  },
]

// 返回上一页
const handleBack = () => {
  // 清除当前文章数据
  articleStore.clearCurrentArticle()
  router.back()
}

// 处理收藏按钮点击
const handleCollect = async () => {
  if (!article.value) return
  try {
    // 切换收藏状态
    const isCollected = articleStore.toggleCollect(article.value.id)
    if (isCollected) {
      await addArticleCollectAPI(article.value.id)
      showSuccessToast('收藏成功')
    } else {
      // 调用取消收藏API
      await cancelArticleCollectAPI(article.value.id)
      showSuccessToast('取消收藏成功')
    }
    // 可以选择跳转到收藏页面或者留在当前页面
    // router.push('/collect')
  } catch (error) {
    console.error('收藏操作失败:', error)
    // 发生错误时恢复原来的状态
    articleStore.toggleCollect(article.value.id)
  }
}

// 处理喜欢按钮点击
const handleLike = async () => {
  if (!article.value) return
  try {
    // 切换喜欢状态
    const isLiked = articleStore.toggleLike(article.value.id)
    if (isLiked) {
      await addArticleLikeAPI(article.value.id)
      showSuccessToast('喜欢成功')
      // 更新喜欢数量
      article.value.likeCount++
    } else {
      // 调用取消喜欢API
      await cancelArticleLikeAPI(article.value.id)
      showSuccessToast('取消喜欢成功')
      // 更新喜欢数量
      article.value.likeCount--
    }
    // 可以选择跳转到喜欢页面或者留在当前页面
    // router.push('/like')
  } catch (error) {
    console.error('喜欢操作失败:', error)
    // 发生错误时恢复原来的状态
    articleStore.toggleLike(article.value.id)
  }
}

// 获取评论列表（本地）
const fetchComments = () => {
  const current = article.value
  if (!current) return
  comments.value = articleStore.getCommentsByArticleId(current.id)
  current.commentCount = comments.value.length
}

// 提交评论（本地保存）
const handleSubmitComment = async () => {
  const current = article.value
  const content = commentContent.value.trim()
  if (!current || !content) {
    showFailToast('评论内容不能为空')
    return
  }

  if (!userProfile.value) {
    await fetchUserProfile()
  }
  const author = userProfile.value
    ? getAuthorFromProfile(userProfile.value)
    : { creator: '当前用户', avatar: assetUrl('/images/wyd.jpg') }

  submittingComment.value = true
  try {
    const newComment: CommentItem = {
      id: Date.now().toString(),
      articleId: current.id,
      content,
      creator: author.creator,
      avatar: author.avatar,
      createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
    }

    articleStore.addComment(newComment)
    fetchComments()

    showSuccessToast('评论成功')
    commentContent.value = ''
    showCommentInput.value = false
  } finally {
    submittingComment.value = false
  }
}

// 组件挂载时从store获取文章详情
onMounted(async () => {
  try {
    // 从Pinia store获取文章数据
    const currentArticle = articleStore.currentArticle
    if (currentArticle) {
      article.value = currentArticle

      // 记录浏览历史
      articleStore.addToHistory(currentArticle)

      // 首次进入时为该文章补充示例评论
      mockComments.forEach((comment) => {
        if (
          comment.articleId === currentArticle.id &&
          !articleStore.comments.some((c) => c.id === comment.id)
        ) {
          articleStore.addComment(comment)
        }
      })

      // 获取当前登录用户的真实信息
      await fetchUserProfile()

      // 旧评论数据里占位的“当前用户”以及当前用户的历史评论，同步为最新的真实用户名和头像
      if (userProfile.value) {
        const author = getAuthorFromProfile(userProfile.value)
        articleStore.updateCommentAuthor('当前用户', author.creator, author.avatar)
        if (author.creator !== '当前用户') {
          articleStore.updateCommentAuthor(author.creator, author.creator, author.avatar)
        }
      }

      // 获取评论列表
      fetchComments()
    } else {
      // 如果store中没有文章数据，显示错误并返回列表页
      showFailToast('文章数据加载失败')
      setTimeout(() => {
        router.back()
      }, 1500)
    }
  } catch (error: unknown) {
    console.error('获取文章详情失败:', error)
    // 显示错误提示
    showFailToast((error as { message?: string })?.message || '获取文章详情失败，请稍后重试')
  }
})
</script>

<style scoped>
.article-view {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 76px;
  box-sizing: border-box;
}

.article-content {
  padding: 16px;
  background-color: #fff;
}

.article-title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 16px;
  color: #333;
  line-height: 1.5;
}

.author-info {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.author-avatar {
  flex-shrink: 0;
  margin-right: 12px;
}

.author-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1989fa, #69c0ff);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
}

.author-name {
  font-weight: 500;
  color: #333;
  margin-right: 12px;
}

.publish-time {
  font-size: 14px;
  color: #999;
}

.article-body {
  font-size: 16px;
  line-height: 1.8;
  color: #333;
  margin-bottom: 24px;
}

.article-body p {
  margin-bottom: 12px;
}

.article-body img {
  max-width: 100%;
  height: auto;
  margin: 12px 0;
}

.article-stats {
  display: flex;
  justify-content: space-around;
  padding: 16px 0;
  border-top: 1px solid #eee;
  color: #666;
  font-size: 14px;
}

/* 评论区域样式 */
.comment-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #eee;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.comment-header h3 {
  font-size: 18px;
  font-weight: 500;
  margin: 0;
  color: #333;
}

.comment-input-area {
  margin-bottom: 24px;
}

.comment-editor {
  background-color: #f7f8fa;
  border: 1.5px solid transparent;
  border-radius: 14px;
  padding: 12px 14px 10px;
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}

.comment-editor:focus-within {
  background-color: #fff;
  border-color: #fa6d1d;
  box-shadow: 0 4px 14px rgba(250, 109, 29, 0.12);
}

.comment-textarea {
  display: block;
  width: 100%;
  min-height: 66px;
  padding: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: #323233;
  resize: none;
  box-sizing: border-box;
}

.comment-textarea::placeholder {
  color: #969799;
}

.comment-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
}

.comment-count {
  font-size: 12px;
  color: #969799;
  font-variant-numeric: tabular-nums;
}

.comment-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-cancel {
  height: 32px;
  padding: 0 14px;
  border: none;
  border-radius: 16px;
  background: transparent;
  color: #646566;
  font-size: 13px;
  cursor: pointer;
}

.btn-cancel:active {
  background-color: rgba(0, 0, 0, 0.05);
}

.btn-submit {
  height: 32px;
  padding: 0 18px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(135deg, #ff8a3d, #fa6d1d);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 3px 8px rgba(250, 109, 29, 0.28);
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.btn-submit:active {
  transform: scale(0.96);
}

.btn-submit:disabled {
  opacity: 0.45;
  box-shadow: none;
  cursor: not-allowed;
}

.comment-list {
  margin-bottom: 24px;
}

.comment-item {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.comment-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.comment-avatar {
  flex-shrink: 0;
}

.comment-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #1989fa, #69c0ff);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
}

.comment-content {
  flex: 1;
}

.comment-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
}

.comment-author {
  font-weight: 500;
  color: #333;
}

.comment-time {
  color: #999;
}

.comment-text {
  font-size: 14px;
  line-height: 1.6;
  color: #333;
}

.no-comments {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 0;
  color: #999;
}

.no-comments p {
  margin-top: 12px;
  margin-bottom: 0;
  font-size: 14px;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #666;
}

.loading span {
  margin-top: 8px;
}

/* 底部操作栏 */
.action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 16px;
  height: 56px;
  padding: 0 16px;
  background-color: #fff;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
  box-sizing: border-box;
}

.comment-trigger {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  background-color: #f5f6f7;
  color: #969799;
  font-size: 14px;
  cursor: pointer;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 44px;
  color: #646566;
  font-size: 11px;
  line-height: 1.2;
  cursor: pointer;
  user-select: none;
  transition: color 0.2s ease, transform 0.15s ease;
}

.action-item .van-icon {
  color: inherit;
  transition: color 0.2s ease;
}

.action-item:active {
  transform: scale(0.9);
}

.action-item.active {
  color: #ee0a24;
}
</style>
