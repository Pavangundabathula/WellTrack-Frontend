import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeedbackService } from '../../services/feedback';
import { FeedbackDto } from '../../models/feedback.model';
import { FeedbackForm } from '../../components/feedback-form/feedback-form';

@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [CommonModule, FeedbackForm],
  templateUrl: './feedback.html',
  styleUrl: './feedback.scss',
})
export class Feedback implements OnInit {
  private svc = inject(FeedbackService);

  // ── Signals ───────────────────────────────────────────────────────
  loading    = signal(false);
  error      = signal('');
  feedbacks  = signal<FeedbackDto[]>([]);
  editingId  = signal<string | null>(null);
  deletingId = signal<string | null>(null);

  readonly stars = [1, 2, 3, 4, 5];

  // ── Lifecycle ─────────────────────────────────────────────────────
  ngOnInit(): void {
    this.load();
  }

  // ── Data ─────────────────────────────────────────────────────────
  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.svc.getMyFeedback().subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.succeeded) {
          this.feedbacks.set(res.data ?? []);
        } else {
          this.error.set(res.message ?? 'Failed to load feedback.');
        }
      },
      error: () => { this.loading.set(false); this.error.set('Request failed.'); },
    });
  }

  // ── Edit ─────────────────────────────────────────────────────────
  startEdit(id: string): void { this.editingId.set(id); }
  cancelEdit(): void           { this.editingId.set(null); }

  onFeedbackUpdated(): void {
    this.editingId.set(null);
    this.load();
  }

  // ── Delete ────────────────────────────────────────────────────────
  delete(fb: FeedbackDto): void {
    if (!confirm('Delete this feedback? This cannot be undone.')) return;
    this.deletingId.set(fb.id);
    this.svc.delete(fb.id).subscribe({
      next: (res) => {
        this.deletingId.set(null);
        if (res.succeeded) {
          this.feedbacks.set(this.feedbacks().filter(f => f.id !== fb.id));
        }
      },
      error: () => { this.deletingId.set(null); },
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────
  isStarFilled(rating: number, n: number): boolean {
    return n <= rating;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  }

  shortId(id: string): string {
    return id.substring(0, 8).toUpperCase();
  }
}
