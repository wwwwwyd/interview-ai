<template>
  <div class="register-view">
    <van-nav-bar title="面经注册" />
    <van-form @submit="onSubmit" class="register-form">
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
      <div class="register-button">
        <van-button block type="primary" native-type="submit"> 提交 </van-button>
      </div>
      <div class="tips">
        <router-link block to="/login">如果已经注册，请登录 </router-link>
      </div>
    </van-form>
  </div>
</template>

<script setup lang="ts">
import { registerAPI } from '@/apis/user'
import router from '@/router/router'
import { showLoadingToast, showSuccessToast } from 'vant'

import { ref } from 'vue'

const username = ref('')
const password = ref('')

const onSubmit = async () => {
  // e.preventDefault()

  showLoadingToast({
    message: '注册中...',
    forbidClick: true,
  })

  // if (!username.value || !password.value) {
  //   return
  // }
  // try {
  const res = await registerAPI({
    username: username.value,
    password: password.value,
  })
  console.log('注册成功', res)
  showSuccessToast('注册成功')
  // const token = await register(username.value, password.value)
  // localStorage.setItem('token', token)
  router.push('/login')
  // } catch (error) {
  //   console.error('注册失败', error)
  //   showFailToast('注册失败，请重试')
  // }
}
</script>

<style scoped>
.register-view {
  .register-form {
    margin-top: 16px;
    .register-button {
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
