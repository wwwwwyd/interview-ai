<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  show: boolean
  type: 'privacy' | 'agreement'
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const close = () => {
  emit('update:show', false)
}

const title = computed(() => (props.type === 'privacy' ? '隐私政策' : '用户协议'))

const sections = computed(() =>
  props.type === 'privacy'
    ? [
        {
          heading: '一、我们收集哪些信息',
          content: '注册和登录时仅收集您填写的用户名，不收集手机号、身份证号等敏感个人信息。',
        },
        {
          heading: '二、本地存储的数据',
          content:
            '浏览历史、评论内容、点赞与收藏标记、主题偏好仅保存在当前浏览器的本地存储中，不会上传到服务器。',
        },
        {
          heading: '三、账号与面经数据',
          content:
            '登录状态、面经列表、点赞与收藏记录通过后端接口保存，仅用于向您展示个人资料及收藏、点赞、历史功能。',
        },
        {
          heading: '四、信息使用与共享',
          content: '我们不会将您的信息用于上述目的之外的用途，也不会向任何第三方出售或提供。',
        },
        {
          heading: '五、您的权利',
          content:
            '您可以随时在「我的」页面退出登录，或清除浏览器本地数据来删除本地保存的浏览历史、评论与偏好设置。',
        },
        {
          heading: '六、联系我们',
          content: '如对本政策有任何疑问，可通过「我的 → 意见反馈」或「帮助与客服」联系我们。',
        },
      ]
    : [
        {
          heading: '一、服务说明',
          content:
            '面经 AI 是面向面试学习的移动端 H5 应用，提供面经浏览、搜索、点赞、收藏、评论等功能。',
        },
        {
          heading: '二、账号规范',
          content: '请妥善保管您的账号和密码，不要转借他人使用；因个人保管不善造成的损失由用户自行承担。',
        },
        {
          heading: '三、内容规范',
          content: '不得发布违法违规、侵犯他人权益或虚假误导的信息，平台有权对违规内容进行处理。',
        },
        {
          heading: '四、知识产权',
          content: '平台展示的面经内容仅供个人学习交流使用，未经允许不得用于商业用途。',
        },
        {
          heading: '五、免责声明',
          content: '面经内容整理自公开渠道及用户分享，仅供参考；本地评论和反馈数据仅保存在当前设备。',
        },
        {
          heading: '六、协议变更',
          content: '本协议可能随版本更新进行调整，更新后继续使用即视为同意变更后的内容。',
        },
      ],
)
</script>

<template>
  <van-popup
    :show="props.show"
    position="bottom"
    round
    @update:show="emit('update:show', $event)"
  >
    <div class="legal-popup">
      <div class="popup-header">
        <span class="popup-title">{{ title }}</span>
        <van-icon name="cross" size="20" class="popup-close" @click="close" />
      </div>

      <div class="legal-body">
        <div v-for="section in sections" :key="section.heading" class="legal-section">
          <h4>{{ section.heading }}</h4>
          <p>{{ section.content }}</p>
        </div>
      </div>
    </div>
  </van-popup>
</template>

<style scoped>
.legal-popup {
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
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
  color: var(--app-text);
}

.popup-close {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--app-text-3);
  cursor: pointer;
  padding: 4px;
}

.legal-body {
  max-height: 62vh;
  overflow-y: auto;
  padding: 4px 16px 8px;
}

.legal-section {
  margin-bottom: 14px;
}

.legal-section:last-child {
  margin-bottom: 0;
}

.legal-section h4 {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text);
}

.legal-section p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--app-text-2);
}
</style>
