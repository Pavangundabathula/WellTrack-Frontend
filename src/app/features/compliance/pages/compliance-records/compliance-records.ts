import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ComplianceService } from '../../services/compliance';
import { ProgramService } from '../../../wellness/services/program';
import { ActivityService } from '../../../wellness/services/activity';
import { ComplianceRecord, CreateComplianceRecordDto } from '../../models/compliance.model';

@Component({
  selector:    'app-compliance-records',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './compliance-records.html',
  styleUrl:    './compliance-records.scss',
})
export class ComplianceRecords implements OnInit {
  readonly svc         = inject(ComplianceService);
  readonly programSvc  = inject(ProgramService);
  readonly activitySvc = inject(ActivityService);

  filterStatus = signal<string>('All');
  statusTabs   = ['All', 'Reported', 'InProgress', 'Closed'];
  severities   = ['Low', 'Medium', 'High', 'Critical'];

  showForm = signal(false);
  form: CreateComplianceRecordDto = this._blank();

  ngOnInit(): void {
    if (this.svc.records().length === 0)  this.svc.loadRecords();
    if (this.svc.policies().length === 0) this.svc.loadPolicies();
    if (this.programSvc.programs().length === 0) this.programSvc.loadPrograms().subscribe();
  }

  onProgramChange(programId: string): void {
    this.form.activityId = null;
    if (programId) this.activitySvc.loadActivities(programId).subscribe();
  }

  get programActivities() {
    return this.activitySvc.activities().filter(a => a.programID === this.form.programId);
  }

  get filtered(): ComplianceRecord[] {
    const s = this.filterStatus();
    if (s === 'All') return this.svc.records();
    return this.svc.records().filter(r => r.status === s);
  }

  setFilter(s: string): void { this.filterStatus.set(s); }

  openForm():  void { this.form = this._blank(); this.showForm.set(true); }
  closeForm(): void { this.showForm.set(false); }

  submit(): void {
    if (!this.form.issueType.trim() || !this.form.programId || !this.form.policyId) return;
    this.svc.createRecord(this.form, () => this.closeForm());
  }

  nextStepLabel(status: string): string {
    return status === 'Reported' ? 'Start' : status === 'InProgress' ? 'Close' : '';
  }

  nextStep(record: ComplianceRecord): void {
    if (record.status === 'Reported')   this.svc.startRecord(record.id);
    if (record.status === 'InProgress') this.svc.closeRecord(record.id);
  }

  severityColor(s: string): string {
    return { Low: 'success', Medium: 'warning', High: 'danger', Critical: 'dark' }[s] ?? 'secondary';
  }

  statusColor(s: string): string {
    return { Reported: 'warning', InProgress: 'primary', Closed: 'secondary' }[s] ?? 'secondary';
  }

  private _blank(): CreateComplianceRecordDto {
    return { programId: '', activityId: null, policyId: '', issueType: '', severity: 'Medium', notes: '' };
  }
}
