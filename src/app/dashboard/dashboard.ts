import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink }                from '@angular/router';
import { CommonModule, DatePipe }    from '@angular/common';
import { AuthService }               from '../core/services/auth';
import { GoalService }               from '../features/participation/services/goal';
import { ParticipationService }      from '../features/participation/services/participation';
import { ComplianceService }         from '../features/compliance/services/compliance';
import { ComplianceRecord }          from '../features/compliance/models/compliance.model';

@Component({
  selector:    'app-dashboard',
  standalone:  true,
  imports:     [RouterLink, CommonModule, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl:    './dashboard.scss',
})
export class Dashboard implements OnInit {
  readonly auth                 = inject(AuthService);
  readonly goalService          = inject(GoalService);
  readonly participationService = inject(ParticipationService);
  readonly complianceSvc        = inject(ComplianceService);

  get userName():    string  { return this.auth.getCurrentName();  }
  get userRole():    string  { return this.auth.getCurrentRole();   }
  get isHROrAdmin(): boolean { return this.auth.isHROrAdmin();      }
  get isHR():        boolean { return this.auth.getCurrentRole() === 'HR'; }

  readonly today = new Date();

  readonly severityOrder: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

  // Open issues sorted by severity
  readonly openIssues = computed(() =>
    this.complianceSvc.records()
      .filter(r => r.status !== 'Closed')
      .sort((a, b) => (this.severityOrder[a.severity] ?? 9) - (this.severityOrder[b.severity] ?? 9))
  );

  // Issues grouped by program — used for the badge count on the dashboard
  readonly issuesByProgram = computed((): { programName: string; issues: ComplianceRecord[] }[] => {
    const map = new Map<string, { programName: string; issues: ComplianceRecord[] }>();
    for (const r of this.openIssues()) {
      if (!map.has(r.programId)) map.set(r.programId, { programName: r.programName || r.programId, issues: [] });
      map.get(r.programId)!.issues.push(r);
    }
    return Array.from(map.values());
  });

  ngOnInit(): void {
    if (this.goalService.goals().length === 0) {
      this.goalService.loadAll();
    }
    if (this.participationService.participations().length === 0) {
      this.participationService.loadMine();
    }
    if (this.isHR && this.complianceSvc.records().length === 0) {
      this.complianceSvc.loadRecords();
    }
  }

  resolveIssue(id: string, status: string): void {
    this.complianceSvc.resolveIssue(id, status);
  }

  severityColor(s: string): string {
    return ({ Low: 'success', Medium: 'warning', High: 'danger', Critical: 'dark' } as Record<string, string>)[s] ?? 'secondary';
  }

  readonly quickActions = [
    { label: 'My Goals',          icon: 'bi-bullseye',           route: '/participation/goals', color: 'text-primary'   },
    { label: 'Wellness Programs',  icon: 'bi-activity',           route: '/wellness',            color: 'text-success'   },
    { label: 'My Participation',   icon: 'bi-person-check',       route: '/participation',       color: 'text-info'      },
    { label: 'Tracker',            icon: 'bi-bar-chart-line',     route: '/engagement/tracker',  color: 'text-warning'   },
    { label: 'Notifications',      icon: 'bi-bell',               route: '/notifications',       color: 'text-secondary' },
    { label: 'My Profile',         icon: 'bi-person-circle',      route: '/identity/profile',    color: 'text-dark'      },
  ];

  readonly adminActions = [
    { label: 'Compliance',  icon: 'bi-shield-check',           route: '/compliance',  color: 'text-danger'  },
    { label: 'Reports',     icon: 'bi-file-earmark-bar-graph', route: '/reporting',   color: 'text-primary' },
  ];
}
