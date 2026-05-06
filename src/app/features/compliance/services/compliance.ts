import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize, switchMap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { ToastService } from '../../../shared/services/toast.service';
import {
  Audit, ComplianceRecord, CreateAuditDto,
  CreateComplianceRecordDto, CreatePolicyDto, Policy,
} from '../models/compliance.model';

@Injectable({ providedIn: 'root' })
export class ComplianceService {
  private http  = inject(HttpClient);
  private toast = inject(ToastService);
  private base  = `${environment.apiUrl}/api/v1`;

  // ── Policies ────────────────────────────────────────────────────────────────
  private _policies        = signal<Policy[]>([]);
  private _policiesLoading = signal(false);
  readonly policies        = this._policies.asReadonly();
  readonly policiesLoading = this._policiesLoading.asReadonly();
  readonly activeCount     = computed(() => this._policies().filter(p => p.status === 'Active').length);

  loadPolicies(): void {
    this._policiesLoading.set(true);
    this.http.get<ApiResponse<Policy[]>>(`${this.base}/policies`)
      .pipe(finalize(() => this._policiesLoading.set(false)))
      .subscribe({
        next: res => this._policies.set(res.data ?? []),
        error: () => this.toast.error('Failed to load policies.')
      });
  }

  createPolicy(dto: CreatePolicyDto, onSuccess?: () => void): void {
    this._policiesLoading.set(true);
    this.http.post<ApiResponse<Policy>>(`${this.base}/policies`, dto)
      .pipe(finalize(() => this._policiesLoading.set(false)))
      .subscribe({
        next: res => {
          this._policies.update(list => [...list, res.data!]);
          this.toast.success('Policy created.');
          onSuccess?.();
        },
        error: () => this.toast.error('Failed to create policy.')
      });
  }

  togglePolicyStatus(id: string, currentStatus: string): void {
    const next = currentStatus === 'Active' ? 2 : 1; // 1=Active, 2=Inactive
    this.http.patch<ApiResponse<object>>(`${this.base}/policies/${id}/status`, next)
      .subscribe({
        next: () => {
          this._policies.update(list =>
            list.map(p => p.id === id
              ? { ...p, status: currentStatus === 'Active' ? 'Inactive' : 'Active' }
              : p)
          );
          this.toast.success('Policy status updated.');
        },
        error: () => this.toast.error('Failed to update policy status.')
      });
  }

  // ── Compliance Records ───────────────────────────────────────────────────────
  private _records        = signal<ComplianceRecord[]>([]);
  private _recordsLoading = signal(false);
  readonly records        = this._records.asReadonly();
  readonly recordsLoading = this._recordsLoading.asReadonly();
  readonly openCount      = computed(() =>
    this._records().filter(r => r.status !== 'Closed').length
  );

  loadRecords(): void {
    this._recordsLoading.set(true);
    this.http.get<ApiResponse<ComplianceRecord[]>>(`${this.base}/compliance-records`)
      .pipe(finalize(() => this._recordsLoading.set(false)))
      .subscribe({
        next: res => this._records.set(res.data ?? []),
        error: () => this.toast.error('Failed to load compliance records.')
      });
  }

  createRecord(dto: CreateComplianceRecordDto, onSuccess?: () => void): void {
    this._recordsLoading.set(true);
    this.http.post<ApiResponse<ComplianceRecord>>(`${this.base}/compliance-records`, dto)
      .pipe(finalize(() => this._recordsLoading.set(false)))
      .subscribe({
        next: res => {
          this._records.update(list => [...list, res.data!]);
          this.toast.success('Issue reported.');
          onSuccess?.();
        },
        error: () => this.toast.error('Failed to report issue.')
      });
  }

  // Used by HR from programs page — closes regardless of current status
  resolveIssue(id: string, status: string): void {
    const base = `${this.base}/compliance-records/${id}`;
    if (status === 'Reported') {
      this.http.patch<ApiResponse<ComplianceRecord>>(`${base}/start`, {})
        .pipe(switchMap(() => this.http.patch<ApiResponse<ComplianceRecord>>(`${base}/close`, {})))
        .subscribe({
          next: res => { if (res.data) this._patchRecord(res.data); this.toast.success('Issue resolved.'); },
          error: () => this.toast.error('Failed to resolve issue.')
        });
    } else {
      this.closeRecord(id);
    }
  }

  startRecord(id: string): void {
    this.http.patch<ApiResponse<ComplianceRecord>>(`${this.base}/compliance-records/${id}/start`, {})
      .subscribe({
        next: res => { if (res.data) this._patchRecord(res.data); this.toast.success('Record started.'); },
        error: () => this.toast.error('Failed to start record.')
      });
  }

  closeRecord(id: string): void {
    this.http.patch<ApiResponse<ComplianceRecord>>(`${this.base}/compliance-records/${id}/close`, {})
      .subscribe({
        next: res => { if (res.data) this._patchRecord(res.data); this.toast.success('Record closed.'); },
        error: () => this.toast.error('Failed to close record.')
      });
  }

  private _patchRecord(updated: ComplianceRecord): void {
    this._records.update(list => list.map(r => r.id === updated.id ? updated : r));
  }

  // ── Audits ───────────────────────────────────────────────────────────────────
  private _audits        = signal<Audit[]>([]);
  private _auditsLoading = signal(false);
  readonly audits        = this._audits.asReadonly();
  readonly auditsLoading = this._auditsLoading.asReadonly();
  readonly draftCount    = computed(() => this._audits().filter(a => a.status === 'Draft').length);

  loadAudits(): void {
    this._auditsLoading.set(true);
    this.http.get<ApiResponse<Audit[]>>(`${this.base}/audits`)
      .pipe(finalize(() => this._auditsLoading.set(false)))
      .subscribe({
        next: res => this._audits.set(res.data ?? []),
        error: () => this.toast.error('Failed to load audits.')
      });
  }

  createAudit(dto: CreateAuditDto, onSuccess?: () => void): void {
    this._auditsLoading.set(true);
    this.http.post<ApiResponse<Audit>>(`${this.base}/audits`, dto)
      .pipe(finalize(() => this._auditsLoading.set(false)))
      .subscribe({
        next: res => {
          this._audits.update(list => [...list, res.data!]);
          this.toast.success('Audit created as draft.');
          onSuccess?.();
        },
        error: () => this.toast.error('Failed to create audit.')
      });
  }

  submitAudit(id: string): void {
    this.http.patch<ApiResponse<Audit>>(`${this.base}/audits/${id}/submit`, {})
      .subscribe({
        next: res => { if (res.data) this._patchAudit(res.data); this.toast.success('Audit submitted.'); },
        error: () => this.toast.error('Failed to submit audit.')
      });
  }

  approveAudit(id: string): void {
    this.http.patch<ApiResponse<Audit>>(`${this.base}/audits/${id}/approve`, {})
      .subscribe({
        next: res => { if (res.data) this._patchAudit(res.data); this.toast.success('Audit approved.'); },
        error: () => this.toast.error('Failed to approve audit.')
      });
  }

  closeAudit(id: string): void {
    this.http.patch<ApiResponse<Audit>>(`${this.base}/audits/${id}/close`, {})
      .subscribe({
        next: res => { if (res.data) this._patchAudit(res.data); this.toast.success('Audit closed.'); },
        error: () => this.toast.error('Failed to close audit.')
      });
  }

  private _patchAudit(updated: Audit): void {
    this._audits.update(list => list.map(a => a.id === updated.id ? updated : a));
  }
}
