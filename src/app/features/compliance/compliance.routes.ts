import { Routes } from '@angular/router';

export const complianceRoutes: Routes = [
  { path: '', redirectTo: 'records', pathMatch: 'full' },
  {
    path: 'policies',
    loadComponent: () => import('./pages/policies/policies').then(m => m.Policies)
  },
  {
    path: 'records',
    loadComponent: () => import('./pages/compliance-records/compliance-records').then(m => m.ComplianceRecords)
  },
  {
    path: 'audits',
    loadComponent: () => import('./pages/audit-logs/audit-logs').then(m => m.AuditLogs)
  },
];
