import { Routes } from '@angular/router';

/**
 * Reporting module routes — loaded inside MainLayout.
 * Protected: HR & Admin roles only (roleGuard applied in app.routes.ts).
 * Member 6: Add your report pages here.
 * Path prefix: /reporting/...
 *
 * API endpoints (reference):
 *   GET /api/v1/reporting/summary
 *   GET /api/v1/reporting/employee/:id
 */
export const reportingRoutes: Routes = [
  // { path: '',       loadComponent: () => import('./pages/report-overview/report-overview').then(m => m.ReportOverview) },
  // { path: 'summary', loadComponent: () => import('./pages/summary/summary').then(m => m.Summary) },
];
