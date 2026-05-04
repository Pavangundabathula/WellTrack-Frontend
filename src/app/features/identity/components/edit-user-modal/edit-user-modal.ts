import { Component, EventEmitter, Input, Output, inject, signal, DestroyRef, OnInit } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs/operators';
import { UserAdminService } from '../../services/user-admin';
import { UserProfile, UserRole, UserStatus, UpdateUserRequest } from '../../models/user.model';

@Component({
  selector: 'app-edit-user-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './edit-user-modal.html'
})
export class EditUserModalComponent implements OnInit {
  @Input({ required: true }) user!: UserProfile;
  @Output() closed = new EventEmitter<boolean>();

  private fb          = inject(FormBuilder);
  private userService = inject(UserAdminService);
  private destroyRef  = inject(DestroyRef);

  loading = signal(false);
  error   = signal<string | null>(null);

  roles = [
    { value: UserRole.Admin,             label: 'Admin' },
    { value: UserRole.HR,                label: 'HR Manager' },
    { value: UserRole.Coach,             label: 'Wellness Coach' },
    { value: UserRole.ComplianceOfficer, label: 'Compliance Officer' },
    { value: UserRole.Employee,          label: 'Employee' }
  ];

  statuses = [
    { value: UserStatus.Active,   label: 'Active' },
    { value: UserStatus.Inactive, label: 'Inactive' },
    { value: UserStatus.Pending,  label: 'Pending' },
    { value: UserStatus.Archived, label: 'Archived' }
  ];

  form = this.fb.group({
    name:   ['', [Validators.required]],
    phone:  [''],
    role:   [UserRole.Employee, [Validators.required]],
    status: [UserStatus.Active,  [Validators.required]]
  });

  get name() { return this.form.controls.name; }

  ngOnInit(): void {
    this.form.patchValue({
      name:   this.user.name,
      phone:  this.user.phone ?? '',
      role:   UserRole[this.user.role as keyof typeof UserRole],
      status: UserStatus[this.user.status as keyof typeof UserStatus]
    });
  }

  private isSubmitting = false;

  submit(): void {
    if (this.isSubmitting) return;
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    this.isSubmitting = true;
    this.loading.set(true);
    this.error.set(null);

    const raw = this.form.getRawValue();
    const dto: UpdateUserRequest = {
      name:   raw.name!,
      phone:  raw.phone ?? '',
      role:   Number(raw.role),
      status: Number(raw.status)
    };

    this.userService.updateUser(this.user.id, dto).subscribe({
      next: () => {
        this.userService.loadUsers().subscribe({
          next:     () => { this.isSubmitting = false; this.closed.emit(true); },
          error:    () => { this.isSubmitting = false; this.closed.emit(true); },
          complete: () => { /* nothing — handled above */ }
        });
      },
      error: (err) => {
        this.error.set(err.error?.message ?? err.message ?? 'Failed to update user.');
        this.loading.set(false);
        this.isSubmitting = false;
      }
    });
  }

  cancel(): void {
    this.closed.emit(false);
  }

  onBackdropClick(event: MouseEvent): void {
  // Only close if the click was directly on the backdrop, not on its children
  if (event.target === event.currentTarget) {
    this.cancel();
  }
}
}