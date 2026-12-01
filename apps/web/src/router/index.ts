import { type LocationQuery, createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import HomeView from '../views/HomeView.vue';
import LoginView from '../views/LoginView.vue';
import RegisterView from '../views/RegisterView.vue';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guest?: boolean;
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { requiresAuth: true } },
    { path: '/login', name: 'login', component: LoginView, meta: { guest: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guest: true } },
    {
      path: '/b/:id',
      name: 'board',
      component: () => import('../views/BoardView.vue'),
      props: (route) => ({ id: Number(route.params.id) }),
      meta: { requiresAuth: true },
      children: [
        {
          path: 'c/:cardId',
          name: 'card',
          component: () => import('../views/CardView.vue'),
          props: (route) => ({ id: Number(route.params.id), cardId: Number(route.params.cardId) }),
        },
      ],
    },
    {
      path: '/boards/:id/settings',
      name: 'board-settings',
      component: () => import('../views/BoardSettingsView.vue'),
      props: (route) => ({ id: Number(route.params.id) }),
      meta: { requiresAuth: true },
    },
    {
      path: '/invite/:token',
      name: 'invite',
      component: () => import('../views/InviteView.vue'),
      props: true,
      meta: { requiresAuth: true },
    },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.guest && auth.isAuthenticated) {
    return { name: 'home' };
  }
});

export function redirectTarget(query: LocationQuery) {
  const redirect = query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/';
}

export default router;
