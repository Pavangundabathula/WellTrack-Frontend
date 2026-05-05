import { Component, Input, Output, EventEmitter, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ProgramService } from '../../services/program';
import { AuthService } from '../../../../core/services/auth';
import { ProgramDto } from '../../models/program.model';

@Component({
  selector: 'app-program-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './program-form-modal.html',
})
export class ProgramFormModal implements OnInit {
  @Input() program?: ProgramDto;
  @Output() closed = new EventEmitter<boolean>();

  private fb             = inject(FormBuilder);
  private programService = inject(ProgramService);
  private auth           = inject(AuthService);

  loading = signal(false);
  error   = signal<string | null>(null);

  get isEdit() { return !!this.program; }

  form = this.fb.group({
    title:       ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.maxLength(1000)]],
    startDate:   ['', Validators.required],
    endDate:     ['', Validators.required],
  });

  get title()       { return this.form.controls.title; }
  get description() { return this.form.controls.description; }
  get startDate()   { return this.form.controls.startDate; }
  get endDate()     { return this.form.controls.endDate; }

  ngOnInit(): void {
    if (this.program) {
      this.form.patchValue({
        title:       this.program.title,
        description: this.program.description,
        startDate:   this.program.startDate.substring(0, 10),
        endDate:     this.program.endDate.substring(0, 10),
      });
    }
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set(null);
    const raw = this.form.getRawValue();

    const call$ = this.isEdit
      ? this.programService.update(this.program!.id, {
          title: raw.title!, description: raw.description!,
          startDate: raw.startDate!, endDate: raw.endDate!,
        })
      : this.programService.create({
          title: raw.title!, description: raw.description!,
          hrID: this.auth.getCurrentUserId(),
          startDate: raw.startDate!, endDate: raw.endDate!,
        });

    call$.subscribe({
      next:  () => this.closed.emit(true),
      error: (err) => { this.error.set(err.message ?? 'Failed to save.'); this.loading.set(false); }
    });
  }

  cancel(): void { this.closed.emit(false); }
  onBackdropClick(e: MouseEvent): void { if (e.target === e.currentTarget) this.cancel(); }
}
