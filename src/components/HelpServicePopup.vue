<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount } from 'vue'
import { showToast } from 'vant'

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const activeTab = ref(0)
const description = ref('')
const email = ref('')

// 客服聊天相关状态
interface ChatMessage {
  id: number
  role: 'bot' | 'user'
  content: string
  // 机器人无法回答时，附带的 QQ 邮箱反馈入口
  emailFeedback?: boolean
  // 触发该条回复的用户提问，用于预填反馈内容
  question?: string
}

// 客服反馈邮箱（仅作展示，可按需修改）
const SERVICE_EMAIL = 'service@mianjing-ai.com'

const view = ref<'tabs' | 'chat'>('tabs')
const messages = ref<ChatMessage[]>([])
const inputText = ref('')
const botTyping = ref(false)
const messagesRef = ref<HTMLElement | null>(null)
const quickQuestions = ['客服工作时间', '如何反馈问题', '忘记密码怎么办', '收藏和点赞在哪看']
let messageId = 0
let replyTimer: ReturnType<typeof setTimeout> | null = null

// QQ 邮箱反馈页面状态
const showEmailFeedback = ref(false)
const feedbackSubject = ref('')
const feedbackEmail = ref('')
const feedbackContent = ref('')

// 关闭弹窗或返回标签页时清理状态
const resetChat = () => {
  if (replyTimer) {
    clearTimeout(replyTimer)
    replyTimer = null
  }
  botTyping.value = false
  showEmailFeedback.value = false
  view.value = 'tabs'
}

const close = () => {
  resetChat()
  emit('update:show', false)
}

const handleShowChange = (value: boolean) => {
  if (!value) {
    resetChat()
  }
  emit('update:show', value)
}

// 提交问题反馈
const submitReport = () => {
  const desc = description.value.trim()
  const mail = email.value.trim()

  if (!desc) {
    showToast('请输入问题描述')
    return
  }
  if (!mail) {
    showToast('请输入邮箱地址')
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    showToast('请输入有效的邮箱地址')
    return
  }

  showToast('问题反馈提交成功，我们将尽快与您联系')
  description.value = ''
  email.value = ''
  close()
}

// 滚动聊天消息到底部
const scrollToBottom = async () => {
  await nextTick()
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight
  }
}

// 根据关键词生成机器人的自动回复
const getBotReply = (text: string): { content: string; emailFeedback?: boolean } => {
  const t = text.toLowerCase()
  if (/(时间|几点|上班|下班|人工)/.test(t)) {
    return {
      content:
        '人工客服工作时间为每天 9:00 - 22:00。非工作时间由智能客服为您解答，您也可以在「我的 → 意见反馈」中留言，我们会尽快通过邮箱回复您。',
    }
  }
  if (/(反馈|意见|建议|bug|投诉)/.test(t)) {
    return {
      content:
        '您可以在「我的 → 意见反馈」中填写问题描述和联系方式提交，也可以在这里直接描述您遇到的问题，我们会尽快处理。',
    }
  }
  if (/(密码|登录|账号|注册|验证码)/.test(t)) {
    return {
      content:
        '当前版本暂不支持在线找回密码。如登录或账号遇到问题，请通过「我的 → 意见反馈」提交您的账号和邮箱，我们会协助您处理。',
    }
  }
  if (/(收藏|点赞|喜欢)/.test(t)) {
    return {
      content:
        '在文章详情页底部可以点赞和收藏；点击底部导航栏的「收藏」「喜欢」标签，可以分别查看收藏和点赞过的面经。',
    }
  }
  if (/(历史|浏览|看过)/.test(t)) {
    return {
      content: '看过的文章会自动记录在「我的 → 历史记录」里，最近浏览的排在最前，最多保留 50 条。',
    }
  }
  if (/(评论)/.test(t)) {
    return { content: '在文章详情页的评论区可以查看和发表评论，评论内容保存在当前设备本地。' }
  }
  if (/(你好|您好|hi|hello|在吗)/.test(t)) {
    return { content: '您好，请问有什么可以帮您？' }
  }
  if (/(谢谢|感谢)/.test(t)) {
    return { content: '不客气，很高兴能帮到您，祝您面试顺利！' }
  }
  return {
    content: '抱歉，我暂时没有理解您的问题。您可以换个说法，或通过 QQ 邮箱把问题反馈给我们。',
    emailFeedback: true,
  }
}

// 打开 QQ 邮箱反馈页面（预填刚才未被解答的提问）
const openEmailFeedback = (question?: string) => {
  feedbackSubject.value = '面经AI问题反馈'
  feedbackEmail.value = ''
  feedbackContent.value = question ? `我想咨询的问题：${question}\n\n详细描述：` : ''
  showEmailFeedback.value = true
}

// 提交邮箱反馈（本地模拟：客服收到后回复到反馈人填写的邮箱）
const sendEmailFeedback = () => {
  if (!feedbackSubject.value.trim()) {
    showToast('请输入邮件主题')
    return
  }
  const mail = feedbackEmail.value.trim()
  if (!mail) {
    showToast('请输入您的邮箱地址')
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    showToast('请输入有效的邮箱地址')
    return
  }
  if (!feedbackContent.value.trim()) {
    showToast('请输入反馈内容')
    return
  }
  showToast('反馈已提交，客服将尽快回复到您的邮箱')
  showEmailFeedback.value = false
  feedbackSubject.value = ''
  feedbackEmail.value = ''
  feedbackContent.value = ''
}

// 进入聊天视图
const openChat = () => {
  messages.value = [
    {
      id: ++messageId,
      role: 'bot',
      content:
        '您好，我是面经 AI 的智能客服。请问有什么可以帮您？您可以直接输入问题，或点击下方常见问题快速咨询。',
    },
  ]
  inputText.value = ''
  botTyping.value = false
  view.value = 'chat'
  scrollToBottom()
}

// 返回标签页视图
const backToTabs = () => {
  resetChat()
}

// 发送消息并触发自动回复
const sendMessage = () => {
  const content = inputText.value.trim()
  if (!content || botTyping.value) return

  messages.value.push({ id: ++messageId, role: 'user', content })
  inputText.value = ''
  botTyping.value = true
  scrollToBottom()

  if (replyTimer) clearTimeout(replyTimer)
  replyTimer = setTimeout(() => {
    const reply = getBotReply(content)
    messages.value.push({
      id: ++messageId,
      role: 'bot',
      content: reply.content,
      emailFeedback: reply.emailFeedback,
      question: reply.emailFeedback ? content : undefined,
    })
    botTyping.value = false
    replyTimer = null
    scrollToBottom()
  }, 600)
}

// 回车发送（输入法组词确认时不触发）
const handleEnter = (e: KeyboardEvent) => {
  if (e.isComposing) return
  sendMessage()
}

// 点击常见问题快捷提问
const askQuick = (question: string) => {
  if (botTyping.value) return
  inputText.value = question
  sendMessage()
}

onBeforeUnmount(() => {
  if (replyTimer) clearTimeout(replyTimer)
})
</script>

<template>
  <van-popup :show="props.show" position="bottom" round @update:show="handleShowChange">
    <!-- 客服聊天视图 -->
    <div v-if="view === 'chat'" class="chat-view">
      <div class="chat-header">
        <van-icon name="arrow-left" size="20" class="chat-back" @click="backToTabs" />
        <div class="chat-title">
          <span class="chat-title-main">在线客服</span>
          <span class="chat-title-sub"><i class="online-dot"></i>智能客服 · 在线</span>
        </div>
        <span class="chat-header-placeholder"></span>
      </div>

      <div class="chat-messages" ref="messagesRef">
        <div v-for="msg in messages" :key="msg.id" class="chat-row" :class="msg.role">
          <div v-if="msg.role === 'bot'" class="chat-avatar">
            <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
              <line
                x1="24"
                y1="13"
                x2="24"
                y2="7"
                stroke="#1989fa"
                stroke-width="3"
                stroke-linecap="round"
              />
              <circle cx="24" cy="5.5" r="2.5" fill="#1989fa" />
              <rect x="7" y="21" width="5" height="9" rx="2.5" fill="#1989fa" />
              <rect x="36" y="21" width="5" height="9" rx="2.5" fill="#1989fa" />
              <rect x="11" y="12" width="26" height="25" rx="8" fill="#1989fa" />
              <circle cx="19" cy="23" r="2.8" fill="#fff" />
              <circle cx="29" cy="23" r="2.8" fill="#fff" />
              <path
                d="M19.5 29.5c1.3 1.6 2.8 2.4 4.5 2.4s3.2-.8 4.5-2.4"
                fill="none"
                stroke="#fff"
                stroke-width="2.4"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <div class="chat-bubble">
            <div>{{ msg.content }}</div>
            <div
              v-if="msg.emailFeedback"
              class="bubble-action"
              @click="openEmailFeedback(msg.question)"
            >
              <van-icon name="envelop-o" size="14" />
              <span>通过 QQ 邮箱反馈</span>
            </div>
          </div>
        </div>

        <div v-if="botTyping" class="chat-row bot">
          <div class="chat-avatar">
            <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
              <line
                x1="24"
                y1="13"
                x2="24"
                y2="7"
                stroke="#1989fa"
                stroke-width="3"
                stroke-linecap="round"
              />
              <circle cx="24" cy="5.5" r="2.5" fill="#1989fa" />
              <rect x="7" y="21" width="5" height="9" rx="2.5" fill="#1989fa" />
              <rect x="36" y="21" width="5" height="9" rx="2.5" fill="#1989fa" />
              <rect x="11" y="12" width="26" height="25" rx="8" fill="#1989fa" />
              <circle cx="19" cy="23" r="2.8" fill="#fff" />
              <circle cx="29" cy="23" r="2.8" fill="#fff" />
              <path
                d="M19.5 29.5c1.3 1.6 2.8 2.4 4.5 2.4s3.2-.8 4.5-2.4"
                fill="none"
                stroke="#fff"
                stroke-width="2.4"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <div class="chat-bubble typing">正在输入...</div>
        </div>
      </div>

      <div v-if="messages.length <= 1 && !botTyping" class="chat-quick">
        <span v-for="q in quickQuestions" :key="q" class="quick-chip" @click="askQuick(q)">
          {{ q }}
        </span>
      </div>

      <div class="chat-input-bar">
        <van-field
          v-model="inputText"
          class="chat-input"
          placeholder="请输入您的问题..."
          enterkeyhint="send"
          @keyup.enter="handleEnter"
        />
        <van-button
          type="primary"
          size="small"
          round
          class="send-btn"
          :disabled="!inputText.trim()"
          @click="sendMessage"
        >
          发送
        </van-button>
      </div>
    </div>

    <!-- 帮助与客服标签页视图 -->
    <div v-else class="tabs-view">
      <div class="popup-header">
        <span class="popup-title">帮助与客服</span>
        <van-icon name="cross" size="20" class="popup-close" @click="close" />
      </div>

      <van-tabs v-model:active="activeTab" line-width="24px">
        <van-tab title="问题反馈">
          <div class="form">
            <div class="form-label">问题描述</div>
            <van-field
              v-model="description"
              type="textarea"
              rows="4"
              maxlength="200"
              show-word-limit
              placeholder="请详细描述您在使用过程中遇到的问题..."
              class="form-field"
            />

            <div class="form-label">邮箱地址</div>
            <van-field
              v-model="email"
              type="email"
              placeholder="请输入您的邮箱地址（用于回复）"
              class="form-field"
            />

            <van-button type="primary" round block class="submit-btn" @click="submitReport">
              提交反馈
            </van-button>
          </div>
        </van-tab>

        <van-tab title="人工客服">
          <div class="service">
            <div class="service-avatar">
              <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
                <line
                  x1="24"
                  y1="13"
                  x2="24"
                  y2="7"
                  stroke="#1989fa"
                  stroke-width="3"
                  stroke-linecap="round"
                />
                <circle cx="24" cy="5.5" r="2.5" fill="#1989fa" />
                <rect x="7" y="21" width="5" height="9" rx="2.5" fill="#1989fa" />
                <rect x="36" y="21" width="5" height="9" rx="2.5" fill="#1989fa" />
                <rect x="11" y="12" width="26" height="25" rx="8" fill="#1989fa" />
                <circle cx="19" cy="23" r="2.8" fill="#fff" />
                <circle cx="29" cy="23" r="2.8" fill="#fff" />
                <path
                  d="M19.5 29.5c1.3 1.6 2.8 2.4 4.5 2.4s3.2-.8 4.5-2.4"
                  fill="none"
                  stroke="#fff"
                  stroke-width="2.4"
                  stroke-linecap="round"
                />
              </svg>
            </div>
            <div class="service-info">
              <div class="service-name">在线客服</div>
              <div class="service-time">工作时间：9:00 - 22:00</div>
            </div>
            <van-button type="primary" round size="small" @click="openChat">联系客服</van-button>
          </div>
          <p class="service-tip">
            智能客服 7×24 小时在线，常见问题可即时解答；人工客服工作时间为 9:00 - 22:00。
          </p>
        </van-tab>
      </van-tabs>
    </div>
  </van-popup>

  <!-- QQ 邮箱反馈页面 -->
  <van-popup v-model:show="showEmailFeedback" position="bottom" round>
    <div class="email-view">
      <div class="email-header">
        <span class="email-title">QQ 邮箱反馈</span>
        <van-icon name="cross" size="20" class="popup-close" @click="showEmailFeedback = false" />
      </div>

      <div class="email-body">
        <div class="email-row">
          <span class="email-label">收件人</span>
          <span class="email-value">{{ SERVICE_EMAIL }}</span>
        </div>
        <div class="email-row">
          <span class="email-label">主题</span>
          <van-field v-model="feedbackSubject" class="email-field" placeholder="请输入邮件主题" />
        </div>
        <div class="email-row">
          <span class="email-label">反馈人邮箱</span>
          <van-field
            v-model="feedbackEmail"
            type="email"
            class="email-field"
            placeholder="请输入您的邮箱，用于接收客服回复"
          />
        </div>

        <div class="email-content-label">反馈内容</div>
        <van-field
          v-model="feedbackContent"
          type="textarea"
          rows="5"
          maxlength="300"
          show-word-limit
          placeholder="请描述您遇到的问题..."
          class="email-textarea"
        />

        <van-button type="primary" round block class="email-send-btn" @click="sendEmailFeedback">
          发送反馈
        </van-button>
      </div>
    </div>
  </van-popup>
</template>

<style scoped>
.tabs-view {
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

.form {
  padding: 12px 16px 4px;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: #323233;
  margin: 12px 0 8px;
}

.form-label:first-child {
  margin-top: 4px;
}

.form-field {
  background-color: #f7f8fa;
  border-radius: 8px;
  padding: 10px 12px;
}

.submit-btn {
  margin-top: 20px;
  height: 44px;
  font-size: 15px;
}

.service {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 16px 0;
  padding: 16px;
  border-radius: 12px;
  background-color: #f7f8fa;
}

.service-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background-color: #e8f3ff;
  flex-shrink: 0;
}

.service-info {
  flex: 1;
  min-width: 0;
}

.service-name {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
}

.service-time {
  margin-top: 4px;
  font-size: 12px;
  color: #969799;
}

.service-tip {
  margin: 16px 16px 4px;
  font-size: 12px;
  line-height: 1.6;
  color: #969799;
}

/* 客服聊天视图 */
.chat-view {
  display: flex;
  flex-direction: column;
  height: 72vh;
}

.chat-header {
  display: flex;
  align-items: center;
  height: 52px;
  padding: 0 16px;
  border-bottom: 1px solid #f2f2f2;
  flex-shrink: 0;
}

.chat-back {
  color: #323233;
  cursor: pointer;
  padding: 4px;
}

.chat-title {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.3;
}

.chat-title-main {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.chat-title-sub {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
  font-size: 11px;
  color: #969799;
}

.online-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: #07c160;
}

.chat-header-placeholder {
  width: 28px;
  flex-shrink: 0;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px 12px;
  background-color: #f7f8fa;
}

.chat-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
}

.chat-row:last-child {
  margin-bottom: 0;
}

.chat-row.user {
  flex-direction: row-reverse;
}

.chat-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #e8f3ff;
  flex-shrink: 0;
}

.chat-bubble {
  max-width: 72%;
  padding: 9px 12px;
  border-radius: 12px;
  border-top-left-radius: 4px;
  background-color: #fff;
  color: #323233;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}

.chat-row.user .chat-bubble {
  border-top-left-radius: 12px;
  border-top-right-radius: 4px;
  background-color: #1989fa;
  color: #fff;
}

.chat-bubble.typing {
  color: #969799;
}

.bubble-action {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f2f2f2;
  color: #1989fa;
  font-size: 13px;
  cursor: pointer;
}

.bubble-action:active {
  opacity: 0.7;
}

.chat-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid #f2f2f2;
  background-color: #fff;
  flex-shrink: 0;
}

.quick-chip {
  padding: 5px 12px;
  border-radius: 14px;
  background-color: #e8f3ff;
  color: #1989fa;
  font-size: 12px;
  cursor: pointer;
}

.quick-chip:active {
  opacity: 0.7;
}

.chat-input-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid #f2f2f2;
  background-color: #fff;
  flex-shrink: 0;
}

.chat-input {
  flex: 1;
  padding: 8px 12px;
  border-radius: 18px;
  background-color: #f7f8fa;
}

.send-btn {
  height: 34px;
  padding: 0 16px;
  flex-shrink: 0;
}

/* QQ 邮箱反馈页面 */
.email-view {
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
}

.email-header {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  height: 52px;
}

.email-title {
  font-size: 16px;
  font-weight: 600;
  color: #323233;
}

.email-body {
  padding: 4px 16px 8px;
}

.email-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #f2f2f2;
}

.email-label {
  width: 76px;
  font-size: 14px;
  color: #969799;
  flex-shrink: 0;
}

.email-value {
  font-size: 14px;
  color: #323233;
}

.email-field {
  flex: 1;
  padding: 0;
  background-color: transparent;
}

.email-content-label {
  margin: 14px 0 8px;
  font-size: 14px;
  color: #969799;
}

.email-textarea {
  background-color: #f7f8fa;
  border-radius: 8px;
  padding: 10px 12px;
}

.email-send-btn {
  margin-top: 18px;
  height: 44px;
  font-size: 15px;
}
</style>
