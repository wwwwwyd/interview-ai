<script setup lang="ts">
import { showToast } from 'vant'
import { assetUrl } from '@/utils/asset'

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const close = () => {
  emit('update:show', false)
}

// 复制应用链接
const copyLink = () => {
  const link = window.location.origin
  navigator.clipboard
    .writeText(link)
    .then(() => {
      showToast('已复制链接')
      close()
    })
    .catch((err) => {
      console.error('复制失败:', err)
      showToast('复制失败，请重试')
    })
}

// 各分享平台官网地址
const shareLinks: Record<string, string> = {
  微信: 'https://weixin.qq.com/',
  QQ: 'https://im.qq.com/',
  小红书: 'https://www.xiaohongshu.com/',
}

// 跳转分享平台官方页面
const shareTo = (platform: string) => {
  const url = shareLinks[platform]
  if (url) {
    window.open(url, '_blank', 'noopener')
  }
  close()
}
</script>

<template>
  <van-popup
    :show="props.show"
    position="bottom"
    round
    @update:show="emit('update:show', $event)"
  >
    <div class="share-popup">
      <div class="popup-header">
        <span class="popup-title">推荐分享</span>
        <van-icon name="cross" size="20" class="popup-close" @click="close" />
      </div>

      <div class="share-grid">
        <div class="share-item" @click="shareTo('微信')">
          <div class="share-icon">
            <img :src="assetUrl('/images/weixin.jpg')" alt="微信" />
          </div>
          <span class="share-label">微信</span>
        </div>
        <div class="share-item" @click="shareTo('QQ')">
          <div class="share-icon">
            <img :src="assetUrl('/images/qq.png')" alt="QQ" />
          </div>
          <span class="share-label">QQ</span>
        </div>
        <div class="share-item" @click="shareTo('小红书')">
          <div class="share-icon">
            <img :src="assetUrl('/images/xiaohongshu.jpg')" alt="小红书" />
          </div>
          <span class="share-label">小红书</span>
        </div>
        <div class="share-item" @click="copyLink">
          <div class="share-icon share-icon-copy">复</div>
          <span class="share-label">复制链接</span>
        </div>
      </div>

      <p class="share-tip">复制链接后发送给好友，即可分享本应用</p>
    </div>
  </van-popup>
</template>

<style scoped>
.share-popup {
  padding-bottom: calc(20px + env(safe-area-inset-bottom));
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  height: 52px;
}

.popup-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.popup-close {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #969799;
  cursor: pointer;
  padding: 4px;
}

.share-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  padding: 20px 12px 4px;
}

.share-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.share-item:active .share-icon {
  transform: scale(0.94);
}

.share-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  overflow: hidden;
  background-color: #f7f8fa;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 0.15s ease;
}

.share-icon img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.share-icon-copy {
  background-color: #323233;
  color: #fff;
  font-size: 22px;
  font-weight: 500;
}

.share-label {
  font-size: 12px;
  color: #646566;
}

.share-tip {
  margin: 16px 16px 0;
  text-align: center;
  font-size: 12px;
  color: #969799;
}
</style>
