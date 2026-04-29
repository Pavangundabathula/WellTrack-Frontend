import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import {
  FeedbackDto,
  CreateFeedbackDto,
  UpdateFeedbackDto,
  FeedbackStatsDto,
} from '../models/feedback.model';

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/v1/feedback`;

  // ── Employee ──────────────────────────────────────────────────────────
  /** All feedback the logged-in employee has ever submitted */
  getMyFeedback(): Observable<ApiResponse<FeedbackDto[]>> {
    return this.http.get<ApiResponse<FeedbackDto[]>>(`${this.base}/my`);
  }

  getById(id: string): Observable<ApiResponse<FeedbackDto>> {
    return this.http.get<ApiResponse<FeedbackDto>>(`${this.base}/${id}`);
  }

  /** Submit feedback — one per employee per program */
  create(dto: CreateFeedbackDto): Observable<ApiResponse<FeedbackDto>> {
    return this.http.post<ApiResponse<FeedbackDto>>(this.base, dto);
  }

  /** Edit own feedback */
  update(id: string, dto: UpdateFeedbackDto): Observable<ApiResponse<FeedbackDto>> {
    return this.http.put<ApiResponse<FeedbackDto>>(`${this.base}/${id}`, dto);
  }

  /** Delete own feedback */
  delete(id: string): Observable<ApiResponse<object>> {
    return this.http.delete<ApiResponse<object>>(`${this.base}/${id}`);
  }

  // ── HR / Admin / Coach ────────────────────────────────────────────────
  /** All feedback (HR/Admin) */
  getAllFeedback(): Observable<ApiResponse<FeedbackDto[]>> {
    return this.http.get<ApiResponse<FeedbackDto[]>>(this.base);
  }

  /** Most recent N feedback entries */
  getRecent(count: number = 10): Observable<ApiResponse<FeedbackDto[]>> {
    return this.http.get<ApiResponse<FeedbackDto[]>>(
      `${this.base}/recent?count=${count}`
    );
  }

  /** All feedback submitted for a specific program */
  getByProgram(programId: string): Observable<ApiResponse<FeedbackDto[]>> {
    return this.http.get<ApiResponse<FeedbackDto[]>>(
      `${this.base}/program/${programId}`
    );
  }

  /** Star-distribution stats + average rating for a program */
  getStatsByProgram(programId: string): Observable<ApiResponse<FeedbackStatsDto>> {
    return this.http.get<ApiResponse<FeedbackStatsDto>>(
      `${this.base}/program/${programId}/stats`
    );
  }
}
