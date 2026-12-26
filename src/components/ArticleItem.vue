<template>
  <!-- 收藏 / 喜欢页：卡片样式 -->
  <div v-if="isCard" class="article-item card" @click="goToArticleDetail">
    <div class="head">
      <van-image v-if="avatarSrc" class="avatar" round width="38" height="38" :src="avatarSrc">
        <template #error>
          <div class="avatar-fallback">{{ avatarText }}</div>
        </template>
      </van-image>
      <div v-else class="avatar avatar-fallback">{{ avatarText }}</div>
      <div class="con">
        <p class="title van-ellipsis">{{ article.stem }}</p>
        <p class="other van-ellipsis">{{ article.creator }} · {{ formatDate(article.createdAt) }}</p>
      </div>
    </div>

    <div class="body van-multi-ellipsis--l2" v-html="article.content"></div>

    <div class="comments-section" v-if="recentComments.length > 0">
      <div class="comments-title">最新评论</div>
      <div class="comment-item van-ellipsis" v-for="comment in recentComments" :key="comment.id">
        <span class="comment-creator">{{ comment.creator }}：</span>
        <span class="comment-content">{{ comment.content }}</span>
      </div>
    </div>

    <div class="foot">
      <span class="stat"><van-icon name="good-job-o" />{{ article.likeCount }}</span>
      <span class="stat"><van-icon name="eye-o" />{{ article.views }}</span>
      <span class="stat"><van-icon name="comment-o" />{{ commentCount }}</span>
      <button
        v-if="actionText"
        type="button"
        class="action-btn"
        :class="{ danger: isDangerAction }"
        @click.stop="handleAction"
      >
        {{ actionText }}
      </button>
    </div>
  </div>

  <!-- 首页 / 浏览历史：原样式 -->
  <van-cell v-else class="article-item" @click="goToArticleDetail">
    <template #title>
      <div class="head">
        <van-image v-if="avatarSrc" class="avatar" round width="40" height="40" :src="avatarSrc">
          <template #error>
            <div class="avatar-fallback">{{ avatarText }}</div>
          </template>
        </van-image>
        <div v-else class="avatar avatar-fallback">{{ avatarText }}</div>
        <div class="con">
          <p class="title van-ellipsis">{{ article.stem }}</p>
          <p class="other">{{ article.creator }} | {{ article.createdAt }}</p>
        </div>
        <!-- 删除浏览历史按钮 -->
        <div class="action-buttons" v-if="isHistoryPage">
          <van-button
            v-if="isHistoryPage"
            type="default"
            size="small"
            @click.stop="handleRemoveHistory"
          >
            删除
          </van-button>
        </div>
      </div>
    </template>

    <template #label>
      <div class="body van-multi-ellipsis--l2" v-html="article.content"></div>
      <div class="comments-section" v-if="recentComments.length > 0">
        <div class="comments-title">最新评论：</div>
        <div class="comment-item van-ellipsis" v-for="comment in recentComments" :key="comment.id">
          <span class="comment-creator">{{ comment.creator }}：</span>
          <span class="comment-content">{{ comment.content }}</span>
        </div>
      </div>
      <div class="foot">
        点赞 {{ article.likeCount }} | 浏览 {{ article.views }} | 评论
        {{ commentCount }}
      </div>
    </template>
  </van-cell>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { computed } from 'vue'
import { useArticleStore } from '@/stores/article'
import { type ArticleRowItem, cancelArticleLikeAPI, cancelArticleCollectAPI } from '@/apis/article'
import { showSuccessToast, showFailToast } from 'vant'
import { normalizeRemoteUrl } from '@/utils/asset'

const props = defineProps<{
  article: ArticleRowItem
  isLikePage?: boolean
  isCollectPage?: boolean
  isHistoryPage?: boolean
}>()

const emit = defineEmits<{
  // 取消喜欢后触发
  (e: 'cancel-like', articleId: string): void
  // 取消收藏后触发
  (e: 'cancel-collect', articleId: string): void
  // 删除浏览历史后触发
  (e: 'remove-history', articleId: string): void
}>()

const router = useRouter()
const articleStore = useArticleStore()

// 只有收藏、喜欢页使用卡片样式
const isCard = computed(() => Boolean(props.isLikePage || props.isCollectPage))

// 获取文章的最新评论（最多显示2条）
const recentComments = computed(() => {
  return articleStore.getCommentsByArticleId(props.article.id).slice(-2)
})

// 获取文章的评论数量
const commentCount = computed(() => {
  return articleStore.getCommentsByArticleId(props.article.id).length
})

const formatDate = (value?: string) => (value ? String(value).slice(0, 10) : '')

const avatarText = computed(() => (props.article.creator || '面').slice(0, 1))

const avatarSrc = computed(() => normalizeRemoteUrl(props.article.avatar))

const actionText = computed(() => {
  if (props.isLikePage) return '取消喜欢'
  if (props.isCollectPage) return '取消收藏'
  return ''
})

const isDangerAction = computed(() => props.isLikePage || props.isCollectPage)

// 点击文章跳转到详情页
const goToArticleDetail = () => {
  // 存储当前文章数据到Pinia store
  articleStore.setCurrentArticle(props.article)
  // 导航到详情页
  router.push('/article')
}

// 取消喜欢
const handleCancelLike = async () => {
  try {
    // 切换喜欢状态
    articleStore.toggleLike(props.article.id)
    // 调用取消喜欢API
    await cancelArticleLikeAPI(props.article.id)
    // 发送取消喜欢事件给父组件
    emit('cancel-like', props.article.id)
    // 显示提示
    showSuccessToast('取消喜欢成功')
  } catch (error) {
    console.error('取消喜欢失败:', error)
    // 发生错误时恢复原来的状态
    articleStore.toggleLike(props.article.id)
    // 显示错误提示
    showFailToast('取消喜欢失败，请稍后重试')
  }
}

// 取消收藏
const handleCancelCollect = async () => {
  try {
    // 切换收藏状态
    articleStore.toggleCollect(props.article.id)
    // 调用取消收藏API
    await cancelArticleCollectAPI(props.article.id)
    // 发送取消收藏事件给父组件
    emit('cancel-collect', props.article.id)
    // 显示提示
    showSuccessToast('取消收藏成功')
  } catch (error) {
    console.error('取消收藏失败:', error)
    // 发生错误时恢复原来的状态
    articleStore.toggleCollect(props.article.id)
    // 显示错误提示
    showFailToast('取消收藏失败，请稍后重试')
  }
}

// 删除浏览历史
const handleRemoveHistory = () => {
  emit('remove-history', props.article.id)
}

const handleAction = () => {
  if (props.isLikePage) handleCancelLike()
  else if (props.isCollectPage) handleCancelCollect()
}
</script>

<!-- 首页 / 浏览历史：原样式（不影响卡片） -->
<style lang="scss">
.article-item:not(.card) {
  padding: 10px 0;

  .head {
    display: flex;
    align-items: center;
    img {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      overflow: hidden;
    }
    .avatar {
      flex-shrink: 0;
    }
    .avatar-fallback {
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
    .con {
      flex: 1;
      overflow: hidden;
      padding-left: 10px;
      p {
        margin: 0;
        line-height: 1.5;
        &.title {
          width: 280px;
          color: #323233;
        }
        &.other {
          font-size: 10px;
          color: #646566;
        }
      }
    }
  }
  .body {
    font-size: 14px;
    color: #646566;
    line-height: 1.6;
    margin-top: 10px;
  }
  .foot {
    font-size: 12px;
    color: #646566;
    margin-top: 10px;
  }

  .comments-section {
    margin-top: 10px;
    padding: 8px;
    background-color: #f8f9fa;
    border-radius: 4px;

    .comments-title {
      font-size: 12px;
      font-weight: bold;
      color: #666;
      margin-bottom: 4px;
    }

    .comment-item {
      font-size: 12px;
      color: #333;
      margin-bottom: 2px;

      .comment-creator {
        color: #1989fa;
      }
    }
  }
}
</style>

<!-- 收藏 / 喜欢：卡片样式（全部限定在 .article-item.card 内，不影响首页/历史） -->
<style lang="scss" scoped>
.article-item.card {
  margin: 0 12px 12px;
  padding: 14px;
  border-radius: 14px;
  background-color: var(--app-card-bg);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:active {
    transform: scale(0.99);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .avatar {
    flex-shrink: 0;
  }

  .avatar.avatar-fallback {
    width: 38px;
    height: 38px;
    border-radius: 50%;
  }

  .avatar-fallback {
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

  .con {
    flex: 1;
    min-width: 0;

    p {
      margin: 0;
      line-height: 1.5;
    }

    .title {
      font-size: 15px;
      font-weight: 600;
      color: var(--app-text);
    }

    .other {
      margin-top: 2px;
      font-size: 12px;
      color: var(--app-text-3);
    }
  }

  .body {
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.65;
    color: var(--app-text-2);
    word-break: break-word;

    :deep(a) {
      color: inherit;
      text-decoration: none;
    }

    :deep(p) {
      margin: 0;
      display: inline;
    }

    :deep(img) {
      display: none;
    }
  }

  .comments-section {
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    background-color: var(--app-field-bg);

    .comments-title {
      margin-bottom: 4px;
      font-size: 12px;
      font-weight: 600;
      color: var(--app-text-2);
    }

    .comment-item {
      font-size: 12px;
      line-height: 1.5;
      color: var(--app-text-2);

      .comment-creator {
        color: #1989fa;
      }
    }
  }

  .foot {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--app-border);
    font-size: 12px;
    color: var(--app-text-3);

    .stat {
      display: inline-flex;
      align-items: center;
      gap: 3px;

      .van-icon {
        font-size: 14px;
        color: var(--app-text-3);
      }
    }

    .action-btn {
      margin-left: auto;
      height: 26px;
      padding: 0 12px;
      border-radius: 13px;
      border: 1px solid var(--app-border);
      background-color: var(--app-field-bg);
      color: var(--app-text-2);
      font-size: 12px;
      line-height: 1;
      cursor: pointer;
      transition: opacity 0.2s ease, transform 0.15s ease;

      &:active {
        transform: scale(0.95);
      }

      &.danger {
        border-color: rgba(238, 10, 36, 0.25);
        background-color: rgba(238, 10, 36, 0.08);
        color: #ee0a24;
      }
    }
  }
}
</style>
