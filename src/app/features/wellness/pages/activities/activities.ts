import { Component, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs/operators';
import { ActivityService } from '../../services/activity';
import { ProgramService } from '../../services/program';
import { AuthService } from '../../../../core/services/auth';
import { ToastService } from '../../../../shared/services/toast.service';
import { ActivityFormModal, ActivityModalMode } from '../../components/activity-form-modal/activity-form-modal';
import { AttendanceModal } from '../../components/attendance-modal/attendance-modal';
import { ResourceModal } from '../../components/resource-modal/resource-modal';
import { ConfirmModal } from '../../../../shared/components/confirm-modal/confirm-modal';
import { ActivityDto } from '../../models/activity.model';
import { ParticipationService } from '../../../../features/participation/services/participation';
import { ComplianceService } from '../../../compliance/services/compliance';

// StatusType: Active=1, Inactive=2, Pending=3, Completed=4, Cancelled=5, Archived=6
// In our flow: Active=Scheduled (default), Pending=InProgress, Completed=Done, Cancelled.
function normalizeStatus(status: any): string {
  if (typeof status === 'number') {
    const map: Record<number, string> = { 1:'active', 2:'inactive', 3:'pending', 4:'completed', 5:'cancelled', 6:'archived' };
    return map[status] ?? '';
  }
  return String(status ?? '').toLowerCase();
}

type ConfirmAction = 'complete' | 'cancel' | 'start';

@Component({
  selector: 'app-activities',
  standalone: true,
  imports: [CommonModule, FormsModule, ActivityFormModal, AttendanceModal, ResourceModal, ConfirmModal],
  templateUrl: './activities.html',
  styleUrl: './activities.scss',
})
export class Activities implements OnInit {
  protected activityService  = inject(ActivityService);
  protected programService   = inject(ProgramService);
  private auth               = inject(AuthService);
  private toast              = inject(ToastService);
  private router             = inject(Router);
  private route              = inject(ActivatedRoute);
  private destroyRef         = inject(DestroyRef);
  private participationSvc   = inject(ParticipationService);
  protected complianceSvc    = inject(ComplianceService);

  issuesPerActivity = computed(() => {
    const map: Record<string, number> = {};
    this.complianceSvc.records()
      .filter(r => r.status !== 'Closed' && r.activityId)
      .forEach(r => { map[r.activityId!] = (map[r.activityId!] ?? 0) + 1; });
    return map;
  });

  loading          = signal(false);
  searchTerm       = signal('');
  programFilter    = signal('');
  statusFilter     = signal('');
  modeFilter       = signal('');
  viewMode         = signal<'today' | 'upcoming' | 'completed'>('today');

  showModal        = signal(false);
  showAttendance   = signal(false);
  showResources    = signal(false);
  showConfirm      = signal(false);
  modalMode        = signal<ActivityModalMode>('create');
  confirmAction    = signal<ConfirmAction>('complete');
  selectedActivity = signal<ActivityDto | null>(null);

  isAdmin    = this.auth.isHROrAdmin();
  isCoach    = this.auth.isCoach();
  isEmployee = this.auth.isEmployee();
  currentUserId = this.auth.getCurrentUserId();

  filteredActivities = computed(() => {
    let list = this.activityService.activities();
    const term    = this.searchTerm().toLowerCase().trim();
    const program = this.programFilter();
    const status  = this.statusFilter().toLowerCase();
    const mode    = this.modeFilter();
    const view    = this.viewMode();

    // "Today" boundaries in local time
    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = new Date(startOfToday); startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    // Coach sees only their assigned activities
    if (this.isCoach) list = list.filter(a => a.assignedCoachID === this.currentUserId);

    list = list.filter(a => {
      const s = normalizeStatus(a.status);
      const d = a.date ? new Date(a.date) : null;
      const isCompletedOrCancelled = s === 'completed' || s === 'cancelled';
      const isToday    = !!d && d >= startOfToday && d < startOfTomorrow && !isCompletedOrCancelled;
      const isUpcoming = !!d && d >= startOfTomorrow && !isCompletedOrCancelled;
      // Completed bucket = explicitly completed/cancelled OR past-date that wasn't picked up by today/upcoming
      const isCompleted = isCompletedOrCancelled || (!!d && d < startOfToday);

      switch (view) {
        case 'today':     return isToday;
        case 'upcoming':  return isUpcoming;
        case 'completed': return isCompleted;
      }
    });

    if (term)    list = list.filter(a => a.title.toLowerCase().includes(term) || a.type.toLowerCase().includes(term));
    if (program) list = list.filter(a => a.programID === program);
    if (status)  list = list.filter(a => normalizeStatus(a.status) === status);
    if (mode)    list = list.filter(a => String(a.mode).toLowerCase() === mode.toLowerCase());
    return list;
  });

  ngOnInit(): void {
    const programId = this.route.snapshot.queryParamMap.get('programId');
    if (programId) this.programFilter.set(programId);
    this.fetchAll();
    if (this.complianceSvc.records().length === 0) this.complianceSvc.loadRecords();
  }

  fetchAll(): void {
    this.loading.set(true);
    this.activityService.loadActivities()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          if (this.programService.programs().length === 0) {
            this.programService.loadPrograms().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
          }
        },
        error: (err) => { this.toast.error(err.message ?? 'Failed to load activities.'); this.loading.set(false); }
      });
  }

  // ─── Create / Assign ────────────────────────────────────
  openCreate(): void {
    this.modalMode.set('create');
    this.selectedActivity.set(null);
    this.showModal.set(true);
  }

  openEdit(a: ActivityDto): void {
    this.modalMode.set('edit');
    this.selectedActivity.set(a);
    this.showModal.set(true);
  }

  openAssignCoach(a: ActivityDto): void {
    this.modalMode.set('assign-coach');
    this.selectedActivity.set(a);
    this.showModal.set(true);
  }

  // Editable while still scheduled (Active). Once started, locked.
  canEdit(a: ActivityDto): boolean {
    return this.isAdmin && normalizeStatus(a.status) === 'active';
  }

  onModalClosed(saved: boolean): void {
    const mode = this.modalMode();
    this.showModal.set(false);
    this.selectedActivity.set(null);
    if (saved) {
      const msg = mode === 'create' ? 'Activity created.'
                : mode === 'edit'   ? 'Activity updated.'
                                    : 'Coach assigned.';
      this.toast.success(msg);
      this.fetchAll();
    }
  }

  // ─── Lifecycle actions ──────────────────────────────────
  startActivity(a: ActivityDto): void {
    this.selectedActivity.set(a);
    this.confirmAction.set('start');
    this.showConfirm.set(true);
  }

  confirmComplete(a: ActivityDto): void {
    this.selectedActivity.set(a);
    this.confirmAction.set('complete');
    this.showConfirm.set(true);
  }

  confirmCancel(a: ActivityDto): void {
    this.selectedActivity.set(a);
    this.confirmAction.set('cancel');
    this.showConfirm.set(true);
  }

  onConfirmed(): void {
    const a = this.selectedActivity();
    if (!a) return;
    const action = this.confirmAction();
    this.showConfirm.set(false);

    const op$ =
      action === 'start'    ? this.activityService.start(a.id) :
      action === 'cancel'   ? this.activityService.cancel(a.id) :
                              this.activityService.complete(a.id);

    op$.pipe(
      switchMap(() => this.activityService.loadActivities()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next:  () => this.toast.success(this.successMessage(action)),
      error: (err) => {
        this.toast.error(err.message ?? 'Action failed.');
        // Whoever lost the race had stale state — refresh so they see reality.
        this.activityService.loadActivities()
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe();
      }
    });
  }

  private successMessage(a: ConfirmAction): string {
    if (a === 'start')    return 'Activity started.';
    if (a === 'cancel')   return 'Activity cancelled.';
    return 'Activity marked complete.';
  }

  // ─── Employee actions ───────────────────────────────────
  joinActivity(a: ActivityDto): void {
    this.activityService.join(a.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success('Joined activity.');
          this.participationSvc.joinActivity(a.programID, a.id, a.title);
          if (a.mode === 'Online') {
            this.router.navigate(['/wellness/activities', a.id]);
          } else {
            this.activityService.loadActivities()
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe();
          }
        },
        error: (err) => {
          this.toast.error(err.message ?? 'Failed to join.');
          this.activityService.loadActivities()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe();
        }
      });
  }

  leaveActivity(a: ActivityDto): void {
    this.activityService.leave(a.id)
      .pipe(
        switchMap(() => this.activityService.loadActivities()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next:  () => this.toast.success('Left activity.'),
        error: (err) => this.toast.error(err.message ?? 'Failed to leave.')
      });
  }

  goToDetails(a: ActivityDto): void {
    this.router.navigate(['/wellness/activities', a.id]);
  }

  // Employee acts on Online: join (if not yet) → details (with iframe + Mark Complete)
  watchOrJoin(a: ActivityDto): void {
    if (!a.isEnrolled) {
      this.activityService.join(a.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.participationSvc.joinActivity(a.programID, a.id, a.title);
            this.router.navigate(['/wellness/activities', a.id]);
          },
          error: (err) => this.toast.error(err.message ?? 'Failed to join.')
        });
    } else {
      this.goToDetails(a);
    }
  }

  // ─── Coach modals ───────────────────────────────────────
  openAttendance(a: ActivityDto): void {
    this.selectedActivity.set(a);
    this.showAttendance.set(true);
  }

  openResources(a: ActivityDto): void {
    this.selectedActivity.set(a);
    this.showResources.set(true);
  }

  // ─── Display helpers ────────────────────────────────────
  typeIcon(type: string): string {
    const map: Record<string, string> = {
      yoga: 'bi-peace', running: 'bi-person-walking', workshop: 'bi-people-fill',
      meditation: 'bi-moon-stars-fill', hiit: 'bi-lightning-fill',
      cycling: 'bi-bicycle', swimming: 'bi-water', nutrition: 'bi-egg-fried',
    };
    return map[type?.toLowerCase()] ?? 'bi-activity';
  }

  statusClass(status: any): string {
    switch (normalizeStatus(status)) {
      case 'active':    return 'bg-success-subtle text-success';
      case 'pending':   return 'bg-warning-subtle text-warning';
      case 'completed': return 'bg-primary-subtle text-primary';
      case 'cancelled': return 'bg-danger-subtle text-danger';
      case 'inactive':  return 'bg-secondary-subtle text-secondary';
      default:          return 'bg-secondary-subtle text-secondary';
    }
  }

  statusLabel(status: any): string {
    const map: Record<string, string> = {
      active: 'Scheduled', pending: 'In Progress', completed: 'Completed',
      cancelled: 'Cancelled', inactive: 'Inactive',
    };
    const s = normalizeStatus(status);
    return map[s] ?? (s.charAt(0).toUpperCase() + s.slice(1));
  }

  modeBadge(mode: any): { cls: string; icon: string; label: string } {
    const m = String(mode ?? '').toLowerCase();
    if (m === 'online') return { cls: 'bg-info-subtle text-info', icon: 'bi-play-btn',  label: 'Online' };
    return { cls: 'bg-success-subtle text-success', icon: 'bi-geo-alt', label: 'Offline' };
  }

  // ─── Status guards ──────────────────────────────────────
  isCancelled(a: ActivityDto): boolean { return normalizeStatus(a.status) === 'cancelled'; }
  isActivityCompleted(a: ActivityDto): boolean { return normalizeStatus(a.status) === 'completed'; }
  canJoin(a: ActivityDto): boolean {
    const s = normalizeStatus(a.status);
    return this.isEmployee && !a.isEnrolled && s !== 'cancelled' && s !== 'completed';
  }

  // ─── Coach guards ───────────────────────────────────────
  isMyActivity(a: ActivityDto): boolean { return this.isCoach && a.assignedCoachID === this.currentUserId; }
  canStart(a: ActivityDto): boolean    { return this.isMyActivity(a) && normalizeStatus(a.status) === 'active'; }
  canComplete(a: ActivityDto): boolean { return this.isMyActivity(a) && (normalizeStatus(a.status) === 'pending' || normalizeStatus(a.status) === 'active'); }
  canCancel(a: ActivityDto): boolean   {
    const s = normalizeStatus(a.status);
    return this.isAdmin && s !== 'completed' && s !== 'cancelled';
  }

  capacityPct(a: ActivityDto): number {
    if (!a.maxParticipants) return 0;
    return Math.min(100, Math.round((a.enrolledCount / a.maxParticipants) * 100));
  }

  capacityColor(pct: number): string {
    if (pct >= 90) return 'bg-danger';
    if (pct >= 60) return 'bg-warning';
    return 'bg-success';
  }
}
