import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { UserService } from '../../services/user';
import { UserProfile } from '../../models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class ProfileComponent implements OnInit {
  private fb          = inject(FormBuilder);
  private userService = inject(UserService);

  profile = signal<UserProfile | null>(null);
  activeTab = signal<'info' | 'password'>('info');

  // Profile form
  profileLoading = signal(false);
  profileError   = signal<string | null>(null);
  profileSuccess = signal<string | null>(null);

  profileForm = this.fb.group({
    name:  ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.pattern(/^\+?[0-9]{10,15}$/)]]
  });

  // Password form
  passwordLoading = signal(false);
  passwordError   = signal<string | null>(null);
  passwordSuccess = signal<string | null>(null);
  showCurrent = false;
  showNew     = false;
  showConfirm = false;

  passwordForm = this.fb.group({
    currentPassword: ['', [Validators.required]],
    newPassword:     ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.passwordsMatch });

  get name()            { return this.profileForm.controls.name; }
  get phone()           { return this.profileForm.controls.phone; }
  get currentPassword() { return this.passwordForm.controls.currentPassword; }
  get newPassword()     { return this.passwordForm.controls.newPassword; }
  get confirmPassword() { return this.passwordForm.controls.confirmPassword; }

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.userService.getMyProfile().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.profile.set(res.data);
          this.profileForm.patchValue({
            name:  res.data.name,
            phone: res.data.phone ?? ''
          });
        }
      },
      error: () => this.profileError.set('Failed to load profile')
    });
  }

  passwordsMatch(group: AbstractControl) {
    const n = group.get('newPassword')?.value;
    const c = group.get('confirmPassword')?.value;
    return n === c ? null : { mismatch: true };
  }

  // ── Update profile ──
  saveProfile(): void {
    if (this.profileForm.invalid) { this.profileForm.markAllAsTouched(); return; }

    this.profileLoading.set(true);
    this.profileError.set(null);
    this.profileSuccess.set(null);

    this.userService.updateProfile(this.profileForm.getRawValue() as any).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.profile.set(res.data);
          this.profileSuccess.set('Profile updated successfully.');
        } else {
          this.profileError.set(res.message ?? 'Update failed');
        }
        this.profileLoading.set(false);
      },
      error: (err) => {
        this.profileError.set(err.error?.message ?? 'Update failed');
        this.profileLoading.set(false);
      }
    });
  }

  // ── Change password ──
  savePassword(): void {
    if (this.passwordForm.invalid) { this.passwordForm.markAllAsTouched(); return; }

    this.passwordLoading.set(true);
    this.passwordError.set(null);
    this.passwordSuccess.set(null);

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();

    this.userService.changePassword({
      currentPassword: currentPassword!,
      newPassword:     newPassword!
    }).subscribe({
      next: () => {
        this.passwordSuccess.set('Password changed successfully.');
        this.passwordForm.reset();
        this.passwordLoading.set(false);
      },
      error: (err) => {
        this.passwordError.set(err.error?.message ?? 'Current password is incorrect.');
        this.passwordLoading.set(false);
      }
    });
  }

  initial(): string {
    return this.profile()?.name?.charAt(0).toUpperCase() ?? 'U';
  }
}