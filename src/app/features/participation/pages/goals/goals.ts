import { Component, inject, OnInit, signal } from '@angular/core';
import { GoalService } from '../../services/goal';
import { Goal } from '../../models/goal.model';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { GoalCard } from '../../components/goal-card/goal-card';
import { ConfirmModal } from '../../../../shared/components/confirm-modal/confirm-modal';

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [RouterLink,CommonModule,GoalCard,ConfirmModal],
  templateUrl: './goals.html',
  styleUrl: './goals.scss',
})
export class Goals implements OnInit {
  readonly goalService = inject(GoalService);

  showConfirm = false;
  pendingDeleteId = '';
  filterStatus = signal('All');

  readonly statusTabs = ['All', 'Active', 'Completed'];

  ngOnInit(): void {
    this.goalService.loadAll();
  }

  get filteredGoals() : Goal[]{
    const f = this.filterStatus();
    if (f === 'All') return this.goalService.goals();
    return this.goalService.goals().filter(x => x.status === f);
  }
   setFilter(status: string): void {
    this.filterStatus.set(status);
  }
  
  onDeleteRequest(id:string):void{
    this.pendingDeleteId = id;
    this.showConfirm = true;
  }
    onDeleteConfirmed(): void {
    this.goalService.remove(this.pendingDeleteId);
    this.showConfirm     = false;
    this.pendingDeleteId = '';
  }

  onDeleteCancelled(): void {
    this.showConfirm     = false;
    this.pendingDeleteId = '';
  }
}
