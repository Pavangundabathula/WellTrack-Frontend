import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule, DatePipe }  from '@angular/common';
import { FormsModule }             from '@angular/forms';
import { Goal }                    from '../../models/goal.model';
import { GoalService }             from '../../services/goal';
import { ProgressBar }             from '../../../../shared/components/progress-bar/progress-bar';
import { StatusBadge }             from '../../../../shared/components/status-badge/status-badge';

@Component({
  selector:    'app-goal-card',
  standalone:  true,
  imports:     [CommonModule, DatePipe, ProgressBar, StatusBadge, FormsModule],
  templateUrl: './goal-card.html',
  styleUrl:    './goal-card.scss',
})
export class GoalCard {

  @Input({ required: true }) goal!: Goal;
  @Output() deleted = new EventEmitter<string>();

  private goalService = inject(GoalService);

  showProgressInput = false;
  showExtendInput   = false;
  newEndDate        = '';

  get todayStr(): string {
    return new Date().toISOString().split('T')[0];
  }

  get canUpdateProgress(): boolean { return this.goal.status === 'Active'; }
  get canDelete():         boolean { return this.goal.status === 'Active'; }
  get canExtend():         boolean { return this.goal.status === 'Active'; }

  onDeleteClick(): void {
    this.deleted.emit(this.goal.id);
  }

  saveProgress(value: string): void {
    const num = +value;
    if (!num || num <= 0) return;
    this.goalService.updateProgress(this.goal.id, { currentValue: num });
    this.showProgressInput = false;
  }

  saveEndDate(): void {
    if (!this.newEndDate) return;
    this.goalService.extendDeadline(this.goal.id, this.newEndDate);
    this.showExtendInput = false;
    this.newEndDate = '';
  }
}
