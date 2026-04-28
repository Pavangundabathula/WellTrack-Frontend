import { Routes } from '@angular/router';

/**
 * PUBLIC routes — loaded inside AuthLayout (no sidebar/navbar).
 * Member 1: Add your login and register components here.
 */
export const identityPublicRoutes: Routes = [
  // Example stub — replace with real login component:
  // { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '', loadComponent: () => import('./pages/login/login').then(m => m.LoginComponent) },
];

/**
 * PROTECTED routes — loaded inside MainLayout (requires authGuard).
 * Member 1: Add your profile and user-management pages here.
 * Path prefix: /identity/...
 */
export const identityRoutes: Routes = [
  // Example stub — replace with real profile component:
  // { path: 'profile', loadComponent: () => import('./pages/profile/profile').then(m => m.Profile) },
  // { path: 'users',   loadComponent: () => import('./pages/user-list/user-list').then(m => m.UserList) },
];
