import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ReportingService } from '../../services/reporting';
import { ProgramReport, EngagementReport, ComplianceReport, UserDistribution } from '../../models/report.model';

@Component({
  selector: 'app-overview-report',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './overview-report.html',
  styleUrl: './overview-report.scss',
})
export class OverviewReport implements OnInit {
  private svc = inject(ReportingService);

  loading = signal(true);
  error   = signal<string | null>(null);

  programs   = signal<ProgramReport | null>(null);
  engagement = signal<EngagementReport | null>(null);
  compliance = signal<ComplianceReport | null>(null);
  userDist   = signal<UserDistribution[]>([]);

  ngOnInit(): void {
    forkJoin({
      programs:   this.svc.getPrograms(),
      engagement: this.svc.getEngagement(),
      compliance: this.svc.getCompliance(),
      userDist:   this.svc.getUserDistribution(),
    }).subscribe({
      next: res => {
        this.programs.set(res.programs);
        this.engagement.set(res.engagement);
        this.compliance.set(res.compliance);
        this.userDist.set(res.userDist);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(err.message ?? 'Failed to load.');
        this.loading.set(false);
      }
    });
  }

  roleClass(role: string): string {
    const map: Record<string, string> = {
      Admin: 'bg-danger', HR: 'bg-primary',
      Coach: 'bg-info', ComplianceOfficer: 'bg-warning', Employee: 'bg-success'
    };
    return map[role] ?? 'bg-secondary';
  }

  roleBadge(role: string): string {
    const map: Record<string, string> = {
      Admin: 'bg-danger-subtle text-danger', HR: 'bg-primary-subtle text-primary',
      Coach: 'bg-info-subtle text-info', ComplianceOfficer: 'bg-warning-subtle text-warning',
      Employee: 'bg-success-subtle text-success'
    };
    return map[role] ?? 'bg-secondary-subtle text-secondary';
  }
}