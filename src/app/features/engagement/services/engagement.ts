import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import {
  EmployeeEngagementDto,
  HrEngagementDto,
  EngagementSummaryDto,
  LeaderboardEntry,
  RecalculateEngagementDto,
} from '../models/engagement.model';

@Injectable({ providedIn: 'root' })
export class EngagementService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/v1/engagement`;

  // ── Employee ──────────────────────────────────────────────────────────
  /** Personal engagement for all programs the employee has a record for */
  getMyEngagement(): Observable<ApiResponse<EmployeeEngagementDto[]>> {
    return this.http.get<ApiResponse<EmployeeEngagementDto[]>>(`${this.base}/my`);
  }

  // ── HR / Admin ────────────────────────────────────────────────────────
  /** All engagement records across every employee and program */
  getAllEngagement(): Observable<ApiResponse<HrEngagementDto[]>> {
    return this.http.get<ApiResponse<HrEngagementDto[]>>(this.base);
  }

  /** All engagement records for one specific employee */
  getByEmployee(employeeId: string): Observable<ApiResponse<HrEngagementDto[]>> {
    return this.http.get<ApiResponse<HrEngagementDto[]>>(
      `${this.base}/employee/${employeeId}`
    );
  }

  /** All employees' engagement in a given program */
  getByProgram(programId: string): Observable<ApiResponse<HrEngagementDto[]>> {
    return this.http.get<ApiResponse<HrEngagementDto[]>>(
      `${this.base}/program/${programId}`
    );
  }

  /** High / Medium / Low counts + average for a program */
  getProgramSummary(programId: string): Observable<ApiResponse<EngagementSummaryDto>> {
    return this.http.get<ApiResponse<EngagementSummaryDto>>(
      `${this.base}/program/${programId}/summary`
    );
  }

  // ── Analytics (open to all authenticated) ────────────────────────────
  /** Top-N leaderboard for a program */
  getLeaderboard(
    programId: string,
    top: number = 10
  ): Observable<ApiResponse<LeaderboardEntry[]>> {
    return this.http.get<ApiResponse<LeaderboardEntry[]>>(
      `${this.base}/program/${programId}/leaderboard?top=${top}`
    );
  }

  // ── HR trigger ────────────────────────────────────────────────────────
  /** Full 5-factor recalculation — HR/Admin only */
  recalculate(dto: RecalculateEngagementDto): Observable<ApiResponse<HrEngagementDto>> {
    return this.http.post<ApiResponse<HrEngagementDto>>(
      `${this.base}/recalculate`,
      dto
    );
  }
}
