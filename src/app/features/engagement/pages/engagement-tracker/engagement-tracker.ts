import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth';
import { EngagementService } from '../../services/engagement';
import {
  EmployeeEngagementDto,
  HrEngagementDto,
  EngagementSummaryDto,
  LeaderboardEntry,
  RecalculateEngagementDto,
} from '../../models/engagement.model';
import { EngagementChart } from '../../components/engagement-chart/engagement-chart';

@Component({
  selector: 'app-engagement-tracker',
  standalone: true,
  imports: [CommonModule, FormsModule, EngagementChart],
  templateUrl: './engagement-tracker.html',
  styleUrl: './engagement-tracker.scss',
})
export class EngagementTracker implements OnInit {
  private svc  = inject(EngagementService);
  readonly auth = inject(AuthService);

  // ── Common ────────────────────────────────────────────────────────
  loading = false;
  error   = '';

  // ── Employee state ────────────────────────────────────────────────
  myEngagement: EmployeeEngagementDto[] = [];

  // ── HR state ──────────────────────────────────────────────────────
  allEngagement: HrEngagementDto[]  = [];
  programIds: string[]              = [];

  // Summary (doughnut)
  selectedSummaryProgram = '';
  summary?: EngagementSummaryDto;
  summaryLoading = false;

  // Table filter
  selectedTableProgram = '';

  // Leaderboard
  selectedLeaderboardProgram = '';
  leaderboard: LeaderboardEntry[] = [];
  leaderboardLoading = false;

  // Per-row recalculate tracker
  private recalculating = new Set<string>();

  // ── Computed ──────────────────────────────────────────────────────
  get isHR():       boolean { return this.auth.isHROrAdmin(); }
  get isEmployee(): boolean { return this.auth.isEmployee(); }

  get filteredEngagement(): HrEngagementDto[] {
    if (!this.selectedTableProgram) return this.allEngagement;
    return this.allEngagement.filter(e => e.programID === this.selectedTableProgram);
  }

  // ── Lifecycle ─────────────────────────────────────────────────────
  ngOnInit(): void {
    if (this.isHR) {
      this.loadAllEngagement();
    } else {
      this.loadMyEngagement();
    }
  }

  // ── Data loaders ──────────────────────────────────────────────────
  private loadMyEngagement(): void {
    this.loading = true;
    this.svc.getMyEngagement().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.succeeded) {
          this.myEngagement = res.data ?? [];
        } else {
          this.error = res.message ?? 'Failed to load engagement data.';
        }
      },
      error: () => { this.loading = false; this.error = 'Request failed.'; },
    });
  }

  private loadAllEngagement(): void {
    this.loading = true;
    this.svc.getAllEngagement().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.succeeded) {
          this.allEngagement = res.data ?? [];
          this.programIds    = [...new Set(this.allEngagement.map(e => e.programID))];
          if (this.programIds.length) {
            this.selectedSummaryProgram    = this.programIds[0];
            this.selectedLeaderboardProgram = this.programIds[0];
            this.loadSummary(this.programIds[0]);
            this.loadLeaderboard(this.programIds[0]);
          }
        } else {
          this.error = res.message ?? 'Failed to load engagement data.';
        }
      },
      error: () => { this.loading = false; this.error = 'Request failed.'; },
    });
  }

  loadSummary(programId: string): void {
    this.summary        = undefined;
    this.summaryLoading = true;
    this.svc.getProgramSummary(programId).subscribe({
      next: (res) => {
        this.summaryLoading = false;
        if (res.succeeded) this.summary = res.data ?? undefined;
      },
      error: () => { this.summaryLoading = false; },
    });
  }

  loadLeaderboard(programId: string): void {
    this.leaderboard        = [];
    this.leaderboardLoading = true;
    this.svc.getLeaderboard(programId, 10).subscribe({
      next: (res) => {
        this.leaderboardLoading = false;
        if (res.succeeded) this.leaderboard = res.data ?? [];
      },
      error: () => { this.leaderboardLoading = false; },
    });
  }

  // ── HR event handlers ─────────────────────────────────────────────
  onSummaryProgramChange(programId: string): void {
    this.selectedSummaryProgram = programId;
    this.loadSummary(programId);
  }

  onLeaderboardProgramChange(programId: string): void {
    this.selectedLeaderboardProgram = programId;
    this.loadLeaderboard(programId);
  }

  recalculate(row: HrEngagementDto): void {
    const key = `${row.employeeID}::${row.programID}`;
    this.recalculating.add(key);

    const dto: RecalculateEngagementDto = {
      employeeId: row.employeeID,
      programId:  row.programID,
    };

    this.svc.recalculate(dto).subscribe({
      next: (res) => {
        this.recalculating.delete(key);
        if (res.succeeded && res.data) {
          const idx = this.allEngagement.findIndex(
            e => e.employeeID === row.employeeID && e.programID === row.programID
          );
          if (idx > -1) {
            const updated = [...this.allEngagement];
            updated[idx]  = res.data;
            this.allEngagement = updated;
          }
        }
      },
      error: () => { this.recalculating.delete(key); },
    });
  }

  isRecalculating(row: HrEngagementDto): boolean {
    return this.recalculating.has(`${row.employeeID}::${row.programID}`);
  }

  // ── Helpers ───────────────────────────────────────────────────────
  levelClass(level: string): string {
    switch (level) {
      case 'High':   return 'success';
      case 'Medium': return 'warning';
      default:       return 'danger';
    }
  }

  levelIcon(level: string): string {
    switch (level) {
      case 'High':   return 'bi-arrow-up-circle-fill';
      case 'Medium': return 'bi-dash-circle-fill';
      default:       return 'bi-arrow-down-circle-fill';
    }
  }

  scoreColorClass(score: number): string {
    if (score >= 75) return 'text-success';
    if (score >= 40) return 'text-warning';
    return 'text-danger';
  }

  shortId(id: string): string {
    return id.substring(0, 8).toUpperCase();
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }
}
