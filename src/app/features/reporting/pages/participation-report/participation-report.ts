import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReportingService } from '../../services/reporting';
import { ParticipationTrendReport } from '../../models/report.model';

@Component({
  selector: 'app-participation-report',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './participation-report.html',
  styleUrl: './participation-report.scss',
})
export class ParticipationReport implements OnInit {
  private svc = inject(ReportingService);

  loading = signal(true);
  error   = signal<string | null>(null);
  report  = signal<ParticipationTrendReport | null>(null);

  ngOnInit(): void {
    this.svc.getParticipationTrends().subscribe({
      next:  data => { this.report.set(data); this.loading.set(false); },
      error: err  => { this.error.set(err.message ?? 'Failed to load.'); this.loading.set(false); }
    });
  }
}