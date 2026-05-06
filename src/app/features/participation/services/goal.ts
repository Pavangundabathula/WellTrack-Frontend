import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { finalize } from 'rxjs';
import { CreateGoalDto, Goal, UpdateGoalDto, UpdateProgressDto } from '../models/goal.model';
import { AuthService } from '../../../core/services/auth';
import { ToastService } from '../../../shared/services/toast.service';

@Injectable({
  providedIn: 'root',
})
export class GoalService {
  //import url and authService
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private base = `${environment.apiUrl}/api/v1/goals`;

  // private signals
  private _goals   = signal<Goal[]>([]);
  private _loading = signal(false);
  private _error   = signal<string | null>(null);

  // expose as readonly
  readonly goals   = this._goals.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error   = this._error.asReadonly();
  // computed 
  readonly totalCount     = computed(() => this._goals().length);
  readonly activeGoals    = computed(() =>
    this._goals().filter(g => g.status === 'Active')
  );
  readonly completedGoals = computed(() =>
    this._goals().filter(g => g.status === 'Completed')
  );
  // GET ALL
  loadAll(): void {
    this._loading.set(true);
    this._error.set(null);
    //http call
    this.http.get<ApiResponse<Goal[]>>(this.base)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: res => this._goals.set(res.data ?? []),
        error: () => this._error.set('Failed to load goals')
      });
  }

  //CREATE
  create(dto: CreateGoalDto, onSuccess?: () => void): void {
    this._loading.set(true);
    const payload: CreateGoalDto = {
      ...dto,
      employeeId: this.auth.getCurrentUserId()
    };

    this.http.post<ApiResponse<Goal>>(this.base, payload)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: res => {
          this._goals.update(list => [...list, res.data!]);
          this.toast.success('Goal created successfully!');
          onSuccess?.();
        },
        error: () => this.toast.error('Failed to create goal.')
      })
  }

  // update progress — backend uses PATCH not PUT
  updateProgress(id: string, dto: UpdateProgressDto): void {
    this._loading.set(true);

    this.http.patch<ApiResponse<Goal>>(`${this.base}/${id}/progress`, dto)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: res => {
          // Backend returns ApiResponse<object> but data shape is still a Goal
          if (res.data) {
            this._goals.update(list =>
              list.map(g => g.id === id ? (res.data as Goal) : g)
            );
          }
          this.toast.success('Progress updated!');
        },
        error: () => this.toast.error('Failed to update progress.')
      });
  }

  extendDeadline(id: string, newEndDate: string): void {
    const goal = this._goals().find(g => g.id === id);
    if (!goal) return;

    const payload: UpdateGoalDto = {
      description:  goal.description,
      targetValue:  goal.targetValue,
      currentValue: goal.currentValue,
      endDate:      newEndDate
    };

    this._loading.set(true);
    this.http.put<ApiResponse<Goal>>(`${this.base}/${id}`, payload)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe({
        next: res => {
          if (res.data) {
            this._goals.update(list =>
              list.map(g => g.id === id ? res.data! : g)
            );
          }
          this.toast.success('Deadline extended!');
        },
        error: () => this.toast.error('Failed to extend deadline.')
      });
  }

  remove(id: string): void {
    this._loading.set(true);

    this.http.delete<ApiResponse<null>>(`${this.base}/${id}`)
      .pipe(finalize(() => this._loading.set(false)))
      .subscribe(
        {
          next: () => {
            this._goals.update(list => list.filter(x => x.id !== id));
            this.toast.success('Goal deleted.');
          },
          error: () => this.toast.error('Failed to delete goal.')
        }
      )
  }
}



