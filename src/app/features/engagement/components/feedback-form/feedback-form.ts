import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FeedbackService } from '../../services/feedback';
import {
  FeedbackDto,
  CreateFeedbackDto,
  UpdateFeedbackDto,
} from '../../models/feedback.model';

@Component({
  selector: 'app-feedback-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './feedback-form.html',
  styleUrl: './feedback-form.scss',
})
export class FeedbackForm implements OnInit {
  /** Required when submitting new feedback */
  @Input() programId!: string;
  /** Provide this to switch the form into edit mode */
  @Input() existingFeedback?: FeedbackDto;

  @Output() submitted  = new EventEmitter<void>();
  @Output() cancelled  = new EventEmitter<void>();

  private svc = inject(FeedbackService);

  readonly stars = [1, 2, 3, 4, 5];
  rating      = 0;
  hoverRating = 0;
  comments    = '';
  saving      = false;
  error       = '';

  get isEdit(): boolean { return !!this.existingFeedback; }

  ngOnInit(): void {
    if (this.existingFeedback) {
      this.rating   = this.existingFeedback.rating;
      this.comments = this.existingFeedback.comments ?? '';
    }
  }

  // ── Star interactions ─────────────────────────────────────────────
  setRating(n: number): void  { this.rating = n; }
  setHover(n: number): void   { this.hoverRating = n; }
  clearHover(): void           { this.hoverRating = 0; }

  isStarActive(n: number): boolean {
    return n <= (this.hoverRating || this.rating);
  }

  // ── Submit ────────────────────────────────────────────────────────
  submit(): void {
    if (this.rating === 0) {
      this.error = 'Please select a rating before submitting.';
      return;
    }

    this.saving = true;
    this.error  = '';

    if (this.isEdit) {
      const dto: UpdateFeedbackDto = {
        rating:   this.rating,
        comments: this.comments.trim() || null,
      };
      this.svc.update(this.existingFeedback!.id, dto).subscribe({
        next: (res) => {
          this.saving = false;
          if (res.succeeded) this.submitted.emit();
          else this.error = res.message ?? 'Update failed.';
        },
        error: () => { this.saving = false; this.error = 'Request failed. Please try again.'; },
      });
    } else {
      const dto: CreateFeedbackDto = {
        programId: this.programId,
        rating:    this.rating,
        comments:  this.comments.trim() || undefined,
      };
      this.svc.create(dto).subscribe({
        next: (res) => {
          this.saving = false;
          if (res.succeeded) this.submitted.emit();
          else this.error = res.message ?? 'Submission failed.';
        },
        error: () => { this.saving = false; this.error = 'Request failed. Please try again.'; },
      });
    }
  }

  cancel(): void { this.cancelled.emit(); }
}
