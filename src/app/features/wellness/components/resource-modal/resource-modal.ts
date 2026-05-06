import { Component, Input, Output, EventEmitter, OnInit, inject, signal, DestroyRef } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivityService } from '../../services/activity';
import { ActivityResourceDto } from '../../models/activity.model';

@Component({
  selector: 'app-resource-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './resource-modal.html',
})
export class ResourceModal implements OnInit {
  @Input() sessionId!: string;       // kept name for template compat — actually an activityId now
  @Input() sessionTitle = '';
  @Output() closed = new EventEmitter<void>();

  private fb              = inject(FormBuilder);
  private activityService = inject(ActivityService);
  private destroyRef      = inject(DestroyRef);

  loading    = signal(false);
  submitting = signal(false);
  error      = signal<string | null>(null);
  resources  = signal<ActivityResourceDto[]>([]);

  resourceTypes = ['PDF', 'Video', 'Audio', 'Link'];

  form = this.fb.group({
    title:       ['', [Validators.required, Validators.maxLength(300)]],
    type:        ['PDF', Validators.required],
    url:         ['', [Validators.required, Validators.maxLength(1000)]],
    description: [''],
  });

  ngOnInit(): void {
    this.loadResources();
  }

  loadResources(): void {
    this.loading.set(true);
    this.activityService.getResources(this.sessionId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next:  (list) => { this.resources.set(list); this.loading.set(false); },
        error: (err)  => { this.error.set(err.message ?? 'Failed to load resources.'); this.loading.set(false); }
      });
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const raw = this.form.getRawValue();

    this.activityService.addResource(this.sessionId, {
      title:       raw.title!,
      type:        raw.type!,
      url:         raw.url!,
      description: raw.description || undefined,
    }).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next:  (r) => { this.resources.set([...this.resources(), r]); this.form.reset({ type: 'PDF' }); this.submitting.set(false); },
        error: (err) => { this.error.set(err.message ?? 'Failed to add resource.'); this.submitting.set(false); }
      });
  }

  typeIcon(type: string): string {
    const map: Record<string, string> = { pdf: 'bi-file-earmark-pdf-fill text-danger', video: 'bi-play-circle-fill text-primary', audio: 'bi-music-note-beamed text-warning', link: 'bi-link-45deg text-info' };
    return map[type?.toLowerCase()] ?? 'bi-file-earmark';
  }

  close(): void { this.closed.emit(); }
  onBackdropClick(e: MouseEvent): void { if (e.target === e.currentTarget) this.close(); }
}
