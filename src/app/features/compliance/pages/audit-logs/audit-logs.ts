import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ComplianceService } from '../../services/compliance';
import { AuthService } from '../../../../core/services/auth';
import { CreateAuditDto } from '../../models/compliance.model';

@Component({
  selector:    'app-audit-logs',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './audit-logs.html',
  styleUrl:    './audit-logs.scss',
})
export class AuditLogs implements OnInit {
  readonly svc  = inject(ComplianceService);
  private auth  = inject(AuthService);

  showForm = signal(false);
  scope    = '';
  findings = '';

  ngOnInit(): void {
    if (this.svc.audits().length === 0) this.svc.loadAudits();
  }

  openForm():  void { this.scope = ''; this.findings = ''; this.showForm.set(true); }
  closeForm(): void { this.showForm.set(false); }

  submit(): void {
    if (!this.scope.trim()) return;
    const dto: CreateAuditDto = {
      complianceOfficerId: this.auth.getCurrentUserId(),
      scope: this.scope,
      findings: this.findings || undefined
    };
    this.svc.createAudit(dto, () => this.closeForm());
  }

  nextStepLabel(status: string): string {
    return { Draft: 'Submit', Submitted: 'Approve', Approved: 'Close' }[status] ?? '';
  }

  nextStep(id: string, status: string): void {
    if (status === 'Draft')     this.svc.submitAudit(id);
    if (status === 'Submitted') this.svc.approveAudit(id);
    if (status === 'Approved')  this.svc.closeAudit(id);
  }

  statusColor(s: string): string {
    return { Draft: 'secondary', Submitted: 'warning', Approved: 'success', Rejected: 'danger', Closed: 'dark' }[s] ?? 'secondary';
  }
}
