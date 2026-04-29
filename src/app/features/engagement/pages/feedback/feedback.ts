import { Component, OnInit, inject } from '@angular/core';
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

  loading    = false;
  error      = '';
  feedbacks: FeedbackDto[] = [];

  editingId: string | null  = null;
  deletingId: string | null = null;

  readonly stars = [1, 2, 3, 4, 5];

  // ── Lifecycle ─────────────────────────────────────────────────────
  ngOnInit(): void {
    this.load();
  }

  // ── Data ─────────────────────────────────────────────────────────
  load(): void {
    this.loading = true;
    this.error   = '';
    this.svc.getMyFeedback().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.succeeded) {
          this.feedbacks = res.data ?? [];
        } else {
          this.error = res.message ?? 'Failed to load feedback.';
        }
      },
      error: () => { this.loading = false; this.error = 'Request failed.'; },
    });
  }

  // ── Edit ─────────────────────────────────────────────────────────
  startEdit(id: string): void  { this.editingId = id; }
  cancelEdit(): void            { this.editingId = null; }

  onFeedbackUpdated(): void {
    this.editingId = null;
    this.load();
  }

  // ── Delete ────────────────────────────────────────────────────────
  delete(fb: FeedbackDto): void {
    if (!confirm('Delete this feedback? This cannot be undone.')) return;
    this.deletingId = fb.id;
    this.svc.delete(fb.id).subscribe({
      next: (res) => {
        this.deletingId = null;
        if (res.succeeded) {
          this.feedbacks = this.feedbacks.filter(f => f.id !== fb.id);
        }
      },
      error: () => { this.deletingId = null; },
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
