import { Component, EventEmitter, Output, inject, signal, DestroyRef } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs/operators';
import { UserAdminService } from '../../services/user-admin';
import { UserRole, CreateUserRequest } from '../../models/user.model';

@Component({
  selector: 'app-create-user-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './create-user-modal.html'
})
export class CreateUserModalComponent {
  @Output() closed = new EventEmitter<boolean>();

  private fb          = inject(FormBuilder);
  private userService = inject(UserAdminService);
  private destroyRef  = inject(DestroyRef);

  loading = signal(false);
  error   = signal<string | null>(null);
  showPassword = false;

  roles = [
    { value: UserRole.Admin,             label: 'Admin' },
    { value: UserRole.HR,                label: 'HR Manager' },
    { value: UserRole.Coach,             label: 'Wellness Coach' },
    { value: UserRole.ComplianceOfficer, label: 'Compliance Officer' },
    { value: UserRole.Employee,          label: 'Employee' }
  ];

  form = this.fb.group({
    name:     ['', [Validators.required, Validators.minLength(2)]],
    email:    ['', [Validators.required, Validators.email]],
    phone:    [''],
    role:     [UserRole.Employee, [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  get name()     { return this.form.controls.name; }
  get email()    { return this.form.controls.email; }
  get password() { return this.form.controls.password; }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    this.loading.set(true);
    this.error.set(null);

    const raw = this.form.getRawValue();
    const dto: CreateUserRequest = {
      name:     raw.name!,
      email:    raw.email!,
      phone:    raw.phone ?? '',
      role:     Number(raw.role),
      password: raw.password!
    };

    // ✅ POST → reload list → close modal
    this.userService.createUser(dto)
      .pipe(
        switchMap(() => this.userService.loadUsers()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next:  () => this.closed.emit(true),
        error: (err) => {
          this.error.set(err.message ?? 'Failed to create user.');
          this.loading.set(false);
        }
      });
  }

  cancel(): void {
    this.closed.emit(false);
  }

  onBackdropClick(event: MouseEvent): void {
  if (event.target === event.currentTarget) {
    this.cancel();
  }
}
}