<script setup lang="ts">
import { ref } from 'vue'
import { showToast } from 'vant'

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const content = ref('')
const contact = ref('')

const close = () => {
  emit('update:show', false)
}

// 提交意见反馈
const submitFeedback = () => {
  if (!content.value.trim()) {
    showToast('请输入反馈内容')
    return
  }
  showToast('反馈提交成功，感谢您的支持！')
  content.value = ''
  contact.value = ''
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
    <div class="feedback-popup">
      <div class="popup-header">
        <span class="popup-title">意见反馈</span>
        <van-icon name="cross" size="20" class="popup-close" @click="close" />
      </div>

      <div class="form">
        <div class="form-label">反馈内容</div>
        <van-field
          v-model="content"
          type="textarea"
          rows="5"
          maxlength="200"
          show-word-limit
          placeholder="请描述您的意见或建议..."
          class="form-field"
        />

        <div class="form-label">联系方式（选填）</div>
        <van-field
          v-model="contact"
          placeholder="请输入邮箱或手机号，方便我们回复您"
          class="form-field"
        />

        <van-button type="primary" round block class="submit-btn" @click="submitFeedback">
          提交反馈
        </van-button>
      </div>
    </div>
  </van-popup>
</template>

<style scoped>
.feedback-popup {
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
</style>
