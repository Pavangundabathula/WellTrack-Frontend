import { Routes } from '@angular/router';

/**
 * Compliance module routes — loaded inside MainLayout.
 * Protected: HR & Admin roles only (roleGuard applied in app.routes.ts).
 * Member 5: Add your compliance pages here.
 * Path prefix: /compliance/...
 *
 * API endpoints (reference):
 *   GET  /api/v1/compliance
 *   POST /api/v1/compliance
 */
export const complianceRoutes: Routes = [
  // { path: '', loadComponent: () => import('./pages/compliance-list/compliance-list').then(m => m.ComplianceList) },
];
