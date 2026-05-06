import { Component, OnInit, inject, signal, computed } from '@angular/core';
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
  private svc   = inject(EngagementService);
  readonly auth = inject(AuthService);

  // ── Signals ───────────────────────────────────────────────────────
  loading        = signal(false);
  error          = signal('');

  myEngagement   = signal<EmployeeEngagementDto[]>([]);

  allEngagement  = signal<HrEngagementDto[]>([]);
  programIds     = signal<string[]>([]);

  selectedSummaryProgram     = signal('');
  summary                    = signal<EngagementSummaryDto | undefined>(undefined);
  summaryLoading             = signal(false);

  selectedTableProgram       = signal('');

  selectedLeaderboardProgram = signal('');
  leaderboard                = signal<LeaderboardEntry[]>([]);
  leaderboardLoading         = signal(false);

  private recalculating      = signal<Set<string>>(new Set());

  // ── Computed ──────────────────────────────────────────────────────
  filteredEngagement = computed(() => {
    const filter = this.selectedTableProgram();
    if (!filter) return this.allEngagement();
    return this.allEngagement().filter(e => e.programID === filter);
  });

  get isHR():       boolean { return this.auth.isHROrAdmin(); }
  get isEmployee(): boolean { return this.auth.isEmployee(); }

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
    this.loading.set(true);
    this.svc.getMyEngagement().subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.succeeded) {
          this.myEngagement.set(res.data ?? []);
        } else {
          this.error.set(res.message ?? 'Failed to load engagement data.');
        }
      },
      error: () => { this.loading.set(false); this.error.set('Request failed.'); },
    });
  }

  private loadAllEngagement(): void {
    this.loading.set(true);
    this.svc.getAllEngagement().subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.succeeded) {
          const data = res.data ?? [];
          this.allEngagement.set(data);
          const ids = [...new Set(data.map(e => e.programID))];
          this.programIds.set(ids);
          if (ids.length) {
            this.selectedSummaryProgram.set(ids[0]);
            this.selectedLeaderboardProgram.set(ids[0]);
            this.loadSummary(ids[0]);
            this.loadLeaderboard(ids[0]);
          }
        } else {
          this.error.set(res.message ?? 'Failed to load engagement data.');
        }
      },
      error: () => { this.loading.set(false); this.error.set('Request failed.'); },
    });
  }

  loadSummary(programId: string): void {
    this.summary.set(undefined);
    this.summaryLoading.set(true);
    this.svc.getProgramSummary(programId).subscribe({
      next: (res) => {
        this.summaryLoading.set(false);
        if (res.succeeded) this.summary.set(res.data ?? undefined);
      },
      error: () => { this.summaryLoading.set(false); },
    });
  }

  loadLeaderboard(programId: string): void {
    this.leaderboard.set([]);
    this.leaderboardLoading.set(true);
    this.svc.getLeaderboard(programId, 10).subscribe({
      next: (res) => {
        this.leaderboardLoading.set(false);
        if (res.succeeded) this.leaderboard.set(res.data ?? []);
      },
      error: () => { this.leaderboardLoading.set(false); },
    });
  }

  // ── HR handlers ───────────────────────────────────────────────────
  onSummaryProgramChange(programId: string): void {
    this.selectedSummaryProgram.set(programId);
    this.loadSummary(programId);
  }

  onLeaderboardProgramChange(programId: string): void {
    this.selectedLeaderboardProgram.set(programId);
    this.loadLeaderboard(programId);
  }

  recalculate(row: HrEngagementDto): void {
    const key = `${row.employeeID}::${row.programID}`;
    this.recalculating.update(s => new Set([...s, key]));

    const dto: RecalculateEngagementDto = { employeeId: row.employeeID, programId: row.programID };

    this.svc.recalculate(dto).subscribe({
      next: (res) => {
        this.recalculating.update(s => { const n = new Set(s); n.delete(key); return n; });
        if (res.succeeded && res.data) {
          const idx = this.allEngagement().findIndex(
            e => e.employeeID === row.employeeID && e.programID === row.programID
          );
          if (idx > -1) {
            const updated = [...this.allEngagement()];
            updated[idx]  = res.data;
            this.allEngagement.set(updated);
          }
        }
      },
      error: () => {
        this.recalculating.update(s => { const n = new Set(s); n.delete(key); return n; });
      },
    });
  }

  isRecalculating(row: HrEngagementDto): boolean {
    return this.recalculating().has(`${row.employeeID}::${row.programID}`);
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

  shortId(id: string): string { return id.substring(0, 8).toUpperCase(); }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }
}
