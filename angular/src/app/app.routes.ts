import { Routes } from '@angular/router';
import { Details } from './pages/details';
import { Favorites } from './pages/favorites';
import { Home } from './pages/home';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'titulo/:tipo/:id', component: Details },
  { path: 'favoritos', component: Favorites },
  { path: '**', redirectTo: '' },
];
