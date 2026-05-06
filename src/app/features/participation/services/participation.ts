import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { Participation } from '../models/participation.model';
import { AuthService } from '../../../core/services/auth';
import { ToastService } from '../../../shared/services/toast.service';

@Injectable({ providedIn: 'root' })
export class ParticipationService {
  private http  = inject(HttpClient);
  private auth  = inject(AuthService);
  private toast = inject(ToastService);
  private base  = `${environment.apiUrl}/api/v1/participation`;

  private _participations = signal<Participation[]>([]);
  private _loading        = signal(false);
  private _error          = signal<string | null>(null);

  readonly participations = this._participations.asReadonly();
  readonly loading        = this._loading.asReadonly();
  readonly error          = this._error.asReadonly();

  readonly totalCount     = computed(() => this._participations().length);
  readonly completedCount = computed(() =>
    this._participations().filter(p => p.status === 'Completed').length
  );
  readonly activeCount    = computed(() =>
    this._participations().filter(p => p.status === 'Active').length
  );

  loadMine(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http.get<ApiResponse<Participation[]>>(`${this.base}/my`)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: res => this._participations.set(res.data ?? []),
        error: () => this._error.set('Failed to load participations')
      });
  }

  loadAll(): void {
    this._loading.set(true);
    this._error.set(null);

    this.http.get<ApiResponse<Participation[]>>(this.base)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: res => this._participations.set(res.data ?? []),
        error: () => this._error.set('Failed to load participations')
      });
  }

  joinActivity(programId: string, activityId: string, activityTitle: string): void {
    const payload = { programId, activityId, activityTitle };

    this.http.post<ApiResponse<{ participationId: string }>>(`${this.base}/join-activity`, payload)
      .subscribe({
        next: () => this.loadMine(),
        error: () => this.toast.error('Failed to record participation.')
      });
  }
}
