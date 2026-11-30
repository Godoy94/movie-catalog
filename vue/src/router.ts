import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import DetailsPage from './pages/DetailsPage.vue';
import FavoritesPage from './pages/FavoritesPage.vue';
import HomePage from './pages/HomePage.vue';

export const routes: RouteRecordRaw[] = [
  { path: '/', component: HomePage },
  { path: '/titulo/:tipo/:id', component: DetailsPage },
  { path: '/favoritos', component: FavoritesPage },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});
