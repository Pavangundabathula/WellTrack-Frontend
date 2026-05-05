import { Component, Input, Output, EventEmitter, OnInit, inject, signal, DestroyRef } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators, ReactiveFormsModule } from '@angular/forms';

// Local-time "YYYY-MM-DDTHH:mm" string of "now" for datetime-local [min].
function nowIsoMinute(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${dd}T${hh}:${mm}`;
}

function notInPastDateTime(control: AbstractControl): ValidationErrors | null {
  const v = control.value;
  if (!v) return null;
  return new Date(v).getTime() < Date.now() ? { pastDate: true } : null;
}
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivityService } from '../../services/activity';
import { ProgramService } from '../../services/program';
import { UserAdminService } from '../../../identity/services/user-admin';
import { UserProfile } from '../../../identity/models/user.model';
import { ActivityDto, ActivityMode } from '../../models/activity.model';
import { DatePicker } from '../../../../shared/components/date-picker/date-picker';

export type ActivityModalMode = 'create' | 'edit' | 'assign-coach';

@Component({
  selector: 'app-activity-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, DatePicker],
  templateUrl: './activity-form-modal.html',
})
export class ActivityFormModal implements OnInit {
  @Input() mode: ActivityModalMode = 'create';
  @Input() activity?: ActivityDto;
  @Output() closed = new EventEmitter<boolean>();

  private fb               = inject(FormBuilder);
  private activityService  = inject(ActivityService);
  protected programService = inject(ProgramService);
  private userAdminService = inject(UserAdminService);
  private destroyRef       = inject(DestroyRef);

  loading        = signal(false);
  error          = signal<string | null>(null);
  loadingCoaches = signal(false);
  coaches        = signal<UserProfile[]>([]);
  nowMin         = nowIsoMinute();

  activityTypes = ['Yoga', 'Running', 'Workshop', 'Meditation', 'HIIT', 'Cycling', 'Swimming', 'Nutrition', 'Other'];

  // Cascading location pickers — backend Location stays a string, joined with " > "
  cities    = ['Chennai'];
  buildings: Record<string, string[]> = {
    Chennai: ['SDB1', 'SDB2'],
  };
  floors    = ['Ground floor', '1st floor', '2nd floor', '3rd floor', '4th floor', '5th floor', '6th floor'];
  rooms     = ['1A', '2A', '3A', '4A', '5A', '6A', 'ODC 1', 'ODC 2', 'ODC 3', 'ODC 4', 'ODC 5', 'Auditorium', 'Conference Room A', 'Conference Room B'];

  buildingsForSelectedCity = (): string[] => {
    const c = this.createForm.controls.locCity.value || '';
    return this.buildings[c] ?? [];
  };

  createForm = this.fb.group({
    programID:         ['', Validators.required],
    title:             ['', [Validators.required, Validators.maxLength(200)]],
    description:       ['', [Validators.required, Validators.maxLength(1000)]],
    type:              ['', Validators.required],
    date:              ['', [Validators.required, notInPastDateTime]],
    duration:          [60, [Validators.required, Validators.min(1)]],
    maxParticipants:   [30, [Validators.required, Validators.min(1)]],
    mode:              ['Offline' as ActivityMode, Validators.required],
    // Cascading location selection (combined into the `location` string on submit)
    locCity:           [''],
    locBuilding:       [''],
    locFloor:          [''],
    locRoom:           [''],
    location:          [''],
    videoUrl:          [''],
    assignedCoachID:   [''],
    assignedCoachName: [''],
  });

  assignForm = this.fb.group({
    coachID:   ['', Validators.required],
    coachName: ['', Validators.required],
  });

  ngOnInit(): void {
    if (this.programService.programs().length === 0) {
      this.programService.loadPrograms().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
    this.loadCoaches();

    // In edit mode allow keeping the existing date (it might already be in the past).
    if (this.mode === 'edit') {
      this.createForm.controls.date.removeValidators(notInPastDateTime);
      this.createForm.controls.date.updateValueAndValidity({ emitEvent: false });
    }

    // Pre-fill the form when editing an existing activity.
    if (this.mode === 'edit' && this.activity) {
      const a = this.activity;
      const localIso = a.date ? new Date(a.date).toISOString().slice(0, 16) : '';
      const [city, building, floor, room] = (a.location ?? '').split(' > ');
      this.createForm.patchValue({
        programID:         a.programID,
        title:             a.title,
        description:       a.description,
        type:              a.type,
        date:              localIso,
        duration:          a.duration,
        maxParticipants:   a.maxParticipants,
        mode:              (a.mode as ActivityMode) ?? 'Offline',
        locCity:           city     ?? '',
        locBuilding:       building ?? '',
        locFloor:          floor    ?? '',
        locRoom:           room     ?? '',
        location:          a.location ?? '',
        videoUrl:          a.videoUrl ?? '',
        assignedCoachID:   a.assignedCoachID ?? '',
        assignedCoachName: a.assignedCoachName ?? '',
      });
    }
  }

  private loadCoaches(): void {
    const cached = this.userAdminService.users().filter(u => u.role === 'Coach' && u.status === 'Active');
    if (cached.length > 0) { this.coaches.set(cached); return; }
    this.loadingCoaches.set(true);
    this.userAdminService.loadUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.coaches.set(users.filter(u => u.role === 'Coach' && u.status === 'Active'));
          this.loadingCoaches.set(false);
        },
        error: () => this.loadingCoaches.set(false),
      });
  }

  onModeChange(): void {
    const m = this.createForm.controls.mode.value;
    if (m === 'Offline') this.createForm.patchValue({ videoUrl: '' });
    if (m === 'Online')  this.createForm.patchValue({ location: '', locCity: '', locBuilding: '', locFloor: '', locRoom: '' });
  }

  // City changes ⇒ wipe building (rooms/floors are static so leave alone)
  onLocCityChange(): void {
    this.createForm.patchValue({ locBuilding: '' });
    this.recomputeLocation();
  }

  recomputeLocation(): void {
    const f = this.createForm.controls;
    const parts = [f.locCity.value, f.locBuilding.value, f.locFloor.value, f.locRoom.value].filter(Boolean);
    this.createForm.patchValue({ location: parts.join(' > ') });
  }

  onCreateCoachSelected(coachId: string): void {
    if (!coachId) {
      this.createForm.patchValue({ assignedCoachID: '', assignedCoachName: '' });
      return;
    }
    const coach = this.coaches().find(c => c.id === coachId);
    if (coach) this.createForm.patchValue({ assignedCoachID: coach.id, assignedCoachName: coach.name });
  }

  onAssignCoachSelected(coachId: string): void {
    this.assignForm.controls.coachID.markAsTouched();
    if (!coachId) {
      this.assignForm.patchValue({ coachID: '', coachName: '' });
      return;
    }
    const coach = this.coaches().find(c => c.id === coachId);
    if (coach) this.assignForm.patchValue({ coachID: coach.id, coachName: coach.name });
  }

  submit(): void {
    if (this.mode === 'create' || this.mode === 'edit') this.submitCreateOrEdit();
    else this.submitAssignCoach();
  }

  private submitCreateOrEdit(): void {
    const m = this.createForm.controls.mode.value as ActivityMode;
    if (m === 'Offline' && !this.createForm.controls.location.value)  { this.error.set('Location is required for an offline activity.'); return; }
    if (m === 'Online'  && !this.createForm.controls.videoUrl.value)  { this.error.set('Video URL is required for an online activity.');  return; }

    if (this.createForm.invalid) { this.createForm.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set(null);
    const raw = this.createForm.getRawValue();

    const dto = {
      programID:         raw.programID!,
      title:             raw.title!,
      description:       raw.description!,
      type:              raw.type!,
      date:              raw.date!,
      duration:          raw.duration!,
      maxParticipants:   raw.maxParticipants!,
      mode:              m,
      location:          m === 'Offline' ? raw.location! : undefined,
      videoUrl:          m === 'Online'  ? raw.videoUrl! : undefined,
      assignedCoachID:   raw.assignedCoachID  || undefined,
      assignedCoachName: raw.assignedCoachName || undefined,
    };

    const op$ = this.mode === 'edit' && this.activity
      ? this.activityService.update(this.activity.id, dto)
      : this.activityService.create(dto);

    op$.subscribe({
      next:  () => this.closed.emit(true),
      error: (err) => { this.error.set(err.message ?? `Failed to ${this.mode} activity.`); this.loading.set(false); }
    });
  }

  private submitAssignCoach(): void {
    if (this.assignForm.invalid) { this.assignForm.markAllAsTouched(); return; }
    if (!this.activity) return;
    this.loading.set(true);
    this.error.set(null);
    const raw = this.assignForm.getRawValue();

    this.activityService.assignCoach(this.activity.id, {
      coachID:   raw.coachID!,
      coachName: raw.coachName!,
    }).subscribe({
      next:  () => this.closed.emit(true),
      error: (err) => { this.error.set(err.message ?? 'Failed to assign coach.'); this.loading.set(false); }
    });
  }

  cancel(): void { this.closed.emit(false); }
  onBackdropClick(e: MouseEvent): void { if (e.target === e.currentTarget) this.cancel(); }
}
