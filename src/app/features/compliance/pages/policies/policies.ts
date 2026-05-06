import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ComplianceService } from '../../services/compliance';
import { CreatePolicyDto } from '../../models/compliance.model';

@Component({
  selector:    'app-policies',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './policies.html',
  styleUrl:    './policies.scss',
})
export class Policies implements OnInit {
  readonly svc = inject(ComplianceService);

  showForm  = signal(false);
  severities = ['Low', 'Medium', 'High', 'Critical'];
  categories = ['Safety', 'Data Privacy', 'Attendance', 'Conduct', 'Health', 'Other'];

  form: CreatePolicyDto = this._blank();

  ngOnInit(): void {
    if (this.svc.policies().length === 0) this.svc.loadPolicies();
  }

  openForm():  void { this.form = this._blank(); this.showForm.set(true); }
  closeForm(): void { this.showForm.set(false); }

  submit(): void {
    if (!this.form.policyName.trim()) return;
    this.svc.createPolicy(this.form, () => this.closeForm());
  }

  toggle(id: string, status: string): void {
    this.svc.togglePolicyStatus(id, status);
  }

  severityColor(s: string): string {
    return { Low: 'success', Medium: 'warning', High: 'danger', Critical: 'dark' }[s] ?? 'secondary';
  }

  private _blank(): CreatePolicyDto {
    return { policyName: '', description: '', category: 'Safety', severity: 'Medium' };
  }
}
