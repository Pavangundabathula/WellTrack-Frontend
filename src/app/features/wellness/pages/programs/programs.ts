import { Component, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs/operators';
import { ProgramService } from '../../services/program';
import { AuthService } from '../../../../core/services/auth';
import { ToastService } from '../../../../shared/services/toast.service';
import { ProgramCard } from '../../components/program-card/program-card';
import { ProgramFormModal } from '../../components/program-form-modal/program-form-modal';
import { ConfirmModal } from '../../../../shared/components/confirm-modal/confirm-modal';
import { ProgramDto } from '../../models/program.model';
import { ComplianceService } from '../../../compliance/services/compliance';

// Backend StatusType enum: Active=1, Inactive=2, Pending=3, Completed=4, Cancelled=5, Archived=6
function normalizeStatus(status: any): string {
  if (typeof status === 'number') {
    const map: Record<number, string> = { 1:'active', 2:'inactive', 3:'pending', 4:'completed', 5:'cancelled', 6:'archived' };
    return map[status] ?? '';
  }
  return String(status ?? '').toLowerCase();
}

@Component({
  selector: 'app-programs',
  standalone: true,
  imports: [CommonModule, FormsModule, ProgramCard, ProgramFormModal, ConfirmModal],
  templateUrl: './programs.html',
  styleUrl: './programs.scss',
})
export class Programs implements OnInit {
  protected programService    = inject(ProgramService);
  protected complianceSvc     = inject(ComplianceService);
  private auth                = inject(AuthService);
  private toast               = inject(ToastService);
  private router              = inject(Router);
  private destroyRef          = inject(DestroyRef);

  issuesPerProgram = computed(() => {
    const map: Record<string, number> = {};
    this.complianceSvc.records()
      .filter(r => r.status !== 'Closed')
      .forEach(r => { map[r.programId] = (map[r.programId] ?? 0) + 1; });
    return map;
  });

  selectedProgramId = signal<string | null>(null);

  openIssues = computed(() => {
    const id = this.selectedProgramId();
    if (!id) return [];
    return this.complianceSvc.records().filter(r => r.programId === id && r.status !== 'Closed');
  });

  viewIssues(programId: string): void {
    this.selectedProgramId.set(this.selectedProgramId() === programId ? null : programId);
  }

  resolveIssue(id: string, status: string): void {
    this.complianceSvc.resolveIssue(id, status);
  }

  severityColor(s: string): string {
    return { Low: 'success', Medium: 'warning', High: 'danger', Critical: 'dark' }[s] ?? 'secondary';
  }

  goToActivities(program: ProgramDto): void {
    this.router.navigate(['/wellness/activities'], { queryParams: { programId: program.id } });
  }

  loading         = signal(false);
  searchTerm      = signal('');
  statusFilter    = signal('');
  showFormModal   = signal(false);
  showConfirm     = signal(false);
  selectedProgram = signal<ProgramDto | null>(null);
  confirmAction   = signal<'delete' | 'deactivate'>('delete');

  isAdmin = this.auth.isHROrAdmin();

  filteredPrograms = computed(() => {
    let list = this.programService.programs();
    const term   = this.searchTerm().toLowerCase().trim();
    const status = this.statusFilter().toLowerCase();
    if (term)   list = list.filter(p => p.title.toLowerCase().includes(term) || p.description.toLowerCase().includes(term));
    if (status) list = list.filter(p => normalizeStatus(p.status) === status);
    return list;
  });

  ngOnInit(): void {
    this.fetchPrograms();
    if (this.complianceSvc.records().length === 0) this.complianceSvc.loadRecords();
  }

  fetchPrograms(): void {
    this.loading.set(true);
    this.programService.loadPrograms()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next:  () => this.loading.set(false),
        error: (err) => { this.toast.error(err.message ?? 'Failed to load programs.'); this.loading.set(false); }
      });
  }

  openCreate(): void {
    this.selectedProgram.set(null);
    this.showFormModal.set(true);
  }

  openEdit(program: ProgramDto): void {
    this.selectedProgram.set(program);
    this.showFormModal.set(true);
  }

  onFormClosed(saved: boolean): void {
    const wasEdit = !!this.selectedProgram();
    this.showFormModal.set(false);
    this.selectedProgram.set(null);
    if (saved) {
      this.toast.success(wasEdit ? 'Program updated.' : 'Program created.');
      this.fetchPrograms();
    }
  }

  confirmDelete(program: ProgramDto): void {
    this.selectedProgram.set(program);
    this.confirmAction.set('delete');
    this.showConfirm.set(true);
  }

  confirmDeactivate(program: ProgramDto): void {
    this.selectedProgram.set(program);
    this.confirmAction.set('deactivate');
    this.showConfirm.set(true);
  }

  onConfirmed(): void {
    const p = this.selectedProgram();
    if (!p) return;
    const action = this.confirmAction();
    this.showConfirm.set(false);
    this.selectedProgram.set(null);

    const action$ = action === 'delete'
      ? this.programService.delete(p.id)
      : this.programService.deactivate(p.id);

    action$.pipe(
      switchMap(() => this.programService.loadPrograms()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next:  () => this.toast.success(action === 'delete' ? 'Program deleted.' : 'Program deactivated.'),
      error: (err) => this.toast.error(err.message ?? 'Action failed.')
    });
  }
}
