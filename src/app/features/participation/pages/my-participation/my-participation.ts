import { Component, inject, OnInit, signal } from '@angular/core';
import { ParticipationService } from '../../services/participation';
import { Participation } from '../../models/participation.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-my-participation',
  imports: [CommonModule],
  templateUrl: './my-participation.html',
  styleUrl: './my-participation.scss',
})
export class MyParticipation implements OnInit {
  protected participation = inject(ParticipationService)

  filterStatus = signal<string>('All');
  statusTabs   = ['All', 'Active', 'Completed'];

  get filteredParticipations(): Participation[] {
    const status = this.filterStatus();
    if (status === 'All') return this.participation.participations();
    return this.participation.participations().filter(p => p.status === status);
  }

      setFilter(status: string): void {
    this.filterStatus.set(status);
  }
  ngOnInit(): void {
    this.participation.loadMine();
  }
}
