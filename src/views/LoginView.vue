<template>
  <div class="login-view">
    <van-nav-bar title="面经登录" />
    <van-form @submit="onSubmit" class="login-form">
      <van-cell-group inset>
        <van-field
          v-model="username"
          name="username"
          label="用户名"
          placeholder="用户名"
          :rules="[
            { required: true, message: '请填写用户名' },
            { pattern: /^\w{3,12}$/, message: '用户名必须是大于3位的字符' },
          ]"
        />
        <van-field
          v-model="password"
          type="password"
          name="password"
          label="密码"
          placeholder="密码"
          :rules="[
            { required: true, message: '请填写密码' },
            { pattern: /^[a-zA-Z0-9]{6,12}$/, message: '密码必须为6-12位字母或数字' },
          ]"
        />
      </van-cell-group>
      <div class="login-button">
        <van-button
          block
          type="primary"
          native-type="submit"
          :loading="submitting"
          :disabled="submitting"
        >
          提交
        </van-button>
      </div>
      <div class="tips">
        <router-link block to="/register">如果没有注册，请先注册 </router-link>
      </div>
    </van-form>
  </div>
</template>

<script setup lang="ts">
import { getUserProfileAPI, loginAPI } from '@/apis/user'
import router from '@/router/router'
import { useArticleStore } from '@/stores/article'
import {
  removeStorageToken,
  removeStorageUserId,
  setStorageToken,
  setStorageUserId,
} from '@/utils/storage'
// import request from '@/utils/request'
import { ref } from 'vue'

const username = ref('')
const password = ref('')
const submitting = ref(false)

const onSubmit = async () => {
  // e.preventDefault()
  if (submitting.value || !username.value || !password.value) {
    return
  }

  submitting.value = true
  try {
    const res = await loginAPI({
      username: username.value,
      password: password.value,
    })
    console.log(res)

    // 存储 token
    setStorageToken(res.data.token)

    // 记录当前用户 id，并按该用户加载本地数据（浏览历史、评论、点赞收藏、头像等按账号隔离）
    const profileRes = await getUserProfileAPI()
    setStorageUserId(profileRes.data.id)
    useArticleStore().loadUserData()

    router.push('/home')
  } catch (error) {
    // 失败提示由请求拦截器统一处理；清理可能已写入的 token，避免残留半登录状态
    console.warn('登录失败:', error)
    removeStorageToken()
    removeStorageUserId()
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.login-view {
  .login-form {
    margin-top: 16px;
    .login-button {
      margin: 16px;
    }
    .tips {
      text-align: right;
      margin-top: 16px;
      color: #007aff;
      font-size: 12px;
    }
  }
}
</style>
