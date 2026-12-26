import {
  getStorageToken,
  getStorageUserId,
  isTokenExpired,
  removeStorageToken,
  removeStorageUserId,
  setStorageUserId,
} from '@/utils/storage';
import { getUserProfileAPI } from '@/apis/user';
import { useArticleStore } from '@/stores/article';
import { createRouter, createWebHashHistory } from 'vue-router';

const HomeView = () => import('@/views/tabbar/HomeViem.vue');

const router = createRouter({
  history: createWebHashHistory(),
  // 进入新页面回到顶部，返回上一页时恢复原来的滚动位置
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  },
  routes: [
    {
      path: '/',
      name: 'home',
      redirect: 'home',
      meta: {
        title: '面经AI',
      },
      component: () => import('@/views/LayoutView.vue'),
      children: [
        {
          path: 'home',
          meta: {
            title: '首页',
          },
          component: HomeView,
        },
        {
          path: 'like',
          meta: {
            title: '点赞',
          },
          component: () => import('@/views/tabbar/LikeView.vue'),
        },
        {
          path: 'collect',
          meta: {
            title: '收藏',
          },
          component: () => import('@/views/tabbar/CollectView.vue'),
        },
        {
          path: 'history',
          meta: {
            title: '浏览历史',
          },
          component: () => import('@/views/tabbar/HistoryView.vue'),
        },
        {
          path: 'user',
          meta: {
            title: '个人中心',
          },
          component: () => import('@/views/tabbar/UserView.vue'),
        },
      ],
    },
    {
      path: '/register',
      name: 'register',
      meta: {
        title: '注册',
      },
      component: () => import('@/views/RegisterView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      meta: {
        title: '登录',
      },
      component: () => import('@/views/LoginView.vue'),
    },
    {
      path: '/article',
      name: 'article',
      meta: {
        title: '文章详情',
      },
      component: () => import('@/views/ArticleView.vue'),
    },
  ],
});

const whiteList = ['/register', '/login'];

// 全局路由守卫
router.beforeEach(async (to) => {
  if (to.meta.title) {
    document.title = to.meta.title + ' | 面经AI';
  }
  const token = getStorageToken();
  if (!token) {
    return whiteList.includes(to.path) ? true : '/login';
  }
  // token 已过期时提前清理登录状态并跳转登录页，避免带着失效 token 请求接口
  if (isTokenExpired(token)) {
    removeStorageToken();
    removeStorageUserId();
    useArticleStore().loadUserData();
    return whiteList.includes(to.path) ? true : '/login';
  }
  // 刷新页面后若尚未记录用户 id，先获取并记下，确保本地数据按账号隔离
  if (!getStorageUserId()) {
    try {
      const res = await getUserProfileAPI();
      setStorageUserId(res.data.id);
      useArticleStore().loadUserData();
    } catch (err) {
      console.error('获取当前用户信息失败:', err);
      removeStorageToken();
      return '/login';
    }
  }
  return true;
});

export default router;
