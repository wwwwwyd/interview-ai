<script setup lang="ts">
import { getUserProfileAPI, logoutAPI, type UserProfile } from '@/apis/user'

import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showFailToast, showSuccessToast, showToast } from 'vant'
import HelpServicePopup from '@/components/HelpServicePopup.vue'
import FeedbackPopup from '@/components/FeedbackPopup.vue'
import SharePopup from '@/components/SharePopup.vue'
import LegalPopup from '@/components/LegalPopup.vue'
import { useArticleStore } from '@/stores/article'
import { useThemeStore } from '@/stores/theme'
import { assetUrl } from '@/utils/asset'
import {
  getStorageToken,
  getUserStorageItem,
  isTokenExpired,
  removeStorageToken,
  removeStorageUserId,
  setUserStorageItem,
} from '@/utils/storage'

import 'vant/es/dialog/style'
import 'vant/es/toast/style'
import 'vant/es/icon/style'

const userProfile = ref<UserProfile>()

const getUserProfile = async () => {
  try {
    const res = await getUserProfileAPI()
    userProfile.value = res.data
  } catch (err) {
    console.warn('获取用户信息失败:', err)
  }
}

getUserProfile()

const router = useRouter()
const articleStore = useArticleStore()
const themeStore = useThemeStore()

// 个人数据卡统计
const historyCount = computed(() => articleStore.browsingHistory.length)
const collectCount = computed(() => articleStore.collectedArticles.size)
const likeCount = computed(() => articleStore.likedArticles.size)
const registerDate = computed(() => userProfile.value?.createdAt?.slice(0, 10) || '')

// 本地更换头像（后端无头像更新接口，头像仅保存在本机）
const AVATAR_KEY = 'userAvatar'
const avatarUrl = ref(getUserStorageItem(AVATAR_KEY) || assetUrl('/images/wyd.jpg'))
const avatarInputRef = ref<HTMLInputElement | null>(null)

const triggerAvatarUpload = () => {
  avatarInputRef.value?.click()
}

const compressAvatar = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('图片解析失败'))
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('无法处理图片'))
          return
        }
        // 居中裁剪为正方形后缩放，避免头像变形
        const side = Math.min(img.width, img.height)
        const sx = (img.width - side) / 2
        const sy = (img.height - side) / 2
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })

const handleAvatarChange = async (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    showFailToast('请选择图片文件')
    return
  }
  try {
    const dataUrl = await compressAvatar(file)
    setUserStorageItem(AVATAR_KEY, dataUrl)
    avatarUrl.value = dataUrl
    showSuccessToast('头像更换成功')
  } catch (err) {
    console.error('更换头像失败:', err)
    showFailToast('头像更换失败，请重试')
  }
}

// 隐私政策 / 用户协议弹窗
const showLegalPopup = ref(false)
const legalType = ref<'privacy' | 'agreement'>('privacy')
const openLegal = (type: 'privacy' | 'agreement') => {
  legalType.value = type
  showLegalPopup.value = true
}

const onLogout = async () => {
  try {
    // 二次确认弹窗
    await showConfirmDialog({
      closeOnClickOverlay: true,
      title: '退出登录',
      message: '确定要退出登录吗？',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  const token = getStorageToken()
  if (token && !isTokenExpired(token)) {
    try {
      await logoutAPI()
    } catch (err) {
      // 网络异常等导致接口失败时，仍继续清理本地登录状态
      console.warn('退出登录接口失败:', err)
    }
  }
  removeStorageToken()
  removeStorageUserId()
  // 清空内存中上一个账号的本地数据状态
  articleStore.loadUserData()
  // 退出登录后，清空用户信息
  userProfile.value = undefined
  // 跳转到登录页
  router.push('/login')
}

// 推荐分享弹窗
const showSharePopup = ref(false)

// 推荐分享点击事件处理
const onShare = () => {
  showSharePopup.value = true
}

// 意见反馈弹窗
const showFeedbackPopup = ref(false)

// 意见反馈点击事件处理
const onFeedback = () => {
  showFeedbackPopup.value = true
}

// 检查系统更新
const checkSystemUpdate = () => {
  // 显示正在检查的提示
  showToast({
    message: '正在检查....',
    duration: 1000,
  })

  // 模拟检查过程，延迟后显示结果
  setTimeout(() => {
    showToast({
      message: '已是最新版本 v1.0.0',
      duration: 2000,
    })
  }, 1000)
}

// 帮助与客服弹窗
const showHelpPopup = ref(false)

// 显示帮助与客服选项
const showHelpServiceOptions = () => {
  showHelpPopup.value = true
}
</script>

<template>
  <div class="user-page">
    <div class="help-service" @click="showHelpServiceOptions">帮助与客服</div>
    <div class="system-update" @click="checkSystemUpdate">系统更新</div>
    <div class="profile-card">
      <div class="avatar-ring" @click="triggerAvatarUpload">
        <img :src="avatarUrl" alt="用户头像" />
        <span class="avatar-edit-badge">
          <van-icon name="photograph" size="12" />
        </span>
      </div>
      <input
        ref="avatarInputRef"
        type="file"
        accept="image/*"
        class="avatar-input"
        @change="handleAvatarChange"
      />
      <div class="profile-info">
        <h3 class="profile-name">{{ userProfile?.name || userProfile?.username }}</h3>
      </div>
    </div>

    <!-- 个人数据卡 -->
    <div class="stats-card">
      <div class="stats-header">
        <span class="stats-title">我的数据</span>
        <span v-if="registerDate" class="stats-since">注册于 {{ registerDate }}</span>
      </div>
      <div class="stats-body">
        <div class="stats-item" @click="router.push('/history')">
          <div class="stats-num">{{ historyCount }}</div>
          <div class="stats-label">浏览历史</div>
        </div>
        <div class="stats-item" @click="router.push('/collect')">
          <div class="stats-num">{{ collectCount }}</div>
          <div class="stats-label">我的收藏</div>
        </div>
        <div class="stats-item" @click="router.push('/like')">
          <div class="stats-num">{{ likeCount }}</div>
          <div class="stats-label">我的点赞</div>
        </div>
      </div>
    </div>

    <van-cell-group class="mt20">
      <van-cell class="btn-cell" @click="onShare" title="推荐分享" is-link />
      <van-cell class="btn-cell" @click="onFeedback" title="意见反馈" is-link />
      <van-cell class="btn-cell" @click="openLegal('privacy')" title="隐私政策" is-link />
      <van-cell class="btn-cell" @click="openLegal('agreement')" title="用户协议" is-link />
      <van-cell class="btn-cell" title="深色模式" center>
        <template #right-icon>
          <van-switch
            :model-value="themeStore.dark"
            size="20"
            @update:model-value="(val) => themeStore.setDark(Boolean(val))"
          />
        </template>
      </van-cell>
      <van-cell class="btn-cell" @click="onLogout" title="退出登录" is-link />
    </van-cell-group>

    <div class="about-footer">
      <p>面经AI平台 · v1.0.0</p>
      <p>© 2026 面经AI团队 版权所有</p>
    </div>

    <HelpServicePopup v-model:show="showHelpPopup" />
    <FeedbackPopup v-model:show="showFeedbackPopup" />
    <SharePopup v-model:show="showSharePopup" />
    <LegalPopup v-model:show="showLegalPopup" :type="legalType" />
  </div>
</template>

<style scoped>
.user-page {
  padding: 20px 20px 70px;
  position: relative;
}

.system-update {
  position: absolute;
  top: 20px;
  right: 20px;
  color: #1989fa;
  font-size: 14px;
  cursor: pointer;
  padding: 5px 10px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.system-update:hover {
  background-color: rgba(25, 137, 250, 0.1);
}

.help-service {
  position: absolute;
  top: 20px;
  left: 20px;
  color: #1989fa;
  font-size: 14px;
  cursor: pointer;
  padding: 5px 10px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.help-service:hover {
  background-color: rgba(25, 137, 250, 0.1);
}

/* 个人资料卡 */
.profile-card {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 44px;
  margin-bottom: 16px;
  padding: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, #e8f3ff 0%, #f7fbff 60%, #ffffff 100%);
  box-shadow: 0 4px 16px rgba(25, 137, 250, 0.1);
}

.avatar-ring {
  position: relative;
  flex-shrink: 0;
  width: 76px;
  height: 76px;
  padding: 3px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1989fa, #69c0ff);
  box-sizing: border-box;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.avatar-ring:active {
  transform: scale(0.95);
}

.avatar-edit-badge {
  position: absolute;
  right: -2px;
  bottom: -2px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: #1989fa;
  color: #fff;
  border: 2px solid #fff;
  box-sizing: border-box;
  box-shadow: 0 2px 6px rgba(25, 137, 250, 0.35);
}

.avatar-input {
  display: none;
}

.avatar-ring img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid #fff;
  object-fit: cover;
  box-sizing: border-box;
  background-color: #fff;
}

.profile-info {
  min-width: 0;
}

.profile-name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--app-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 个人数据卡 */
.stats-card {
  background-color: var(--app-card-bg);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 10px rgba(25, 137, 250, 0.12);
}

.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.stats-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text);
}

.stats-since {
  font-size: 12px;
  color: var(--app-text-3);
}

.stats-body {
  display: flex;
}

.stats-item {
  flex: 1;
  text-align: center;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.stats-item:active {
  transform: scale(0.95);
}

.stats-num {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  color: #1989fa;
}

.stats-label {
  margin-top: 4px;
  font-size: 12px;
  color: var(--app-text-3);
}

.mt20 {
  margin-top: 20px;
}

.btn-cell {
  background-color: #ffffff;
  border-radius: 8px;
  margin-bottom: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.btn-cell:active {
  background-color: #f5f5f5;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  transform: translateY(1px);
}

.about-footer {
  margin-top: 24px;
  text-align: center;
}

.about-footer p {
  margin: 0 0 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--app-text-3);
}

.about-footer p:last-child {
  margin-bottom: 0;
}

</style>
