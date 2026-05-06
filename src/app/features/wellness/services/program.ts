import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { ProgramDto, CreateProgramDto, UpdateProgramDto } from '../models/program.model';

@Injectable({ providedIn: 'root' })
export class ProgramService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/v1/programs`;

  programs = signal<ProgramDto[]>([]);

  loadPrograms(): Observable<ProgramDto[]> {
    return this.http.get<ApiResponse<ProgramDto[]>>(this.base).pipe(
      map(res => this.unwrap(res)),
      tap(items => this.programs.set(items))
    );
  }

  getById(id: string): Observable<ProgramDto> {
    return this.http.get<ApiResponse<ProgramDto>>(`${this.base}/${id}`).pipe(
      map(res => this.unwrap(res))
    );
  }

  create(dto: CreateProgramDto): Observable<ProgramDto> {
    return this.http.post<ApiResponse<ProgramDto>>(this.base, dto).pipe(
      map(res => this.unwrap(res))
    );
  }

  update(id: string, dto: UpdateProgramDto): Observable<ProgramDto> {
    return this.http.put<ApiResponse<ProgramDto>>(`${this.base}/${id}`, dto).pipe(
      map(res => this.unwrap(res))
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<ApiResponse<string>>(`${this.base}/${id}`).pipe(
      map(res => { if (!res.succeeded) throw new Error(res.message ?? 'Delete failed'); })
    );
  }

  deactivate(id: string): Observable<void> {
    return this.http.patch<ApiResponse<string>>(`${this.base}/${id}/deactivate`, {}).pipe(
      map(res => { if (!res.succeeded) throw new Error(res.message ?? 'Deactivate failed'); })
    );
  }

  private unwrap<T>(res: ApiResponse<T>): T {
    if (!res.succeeded || res.data == null) throw new Error(res.message ?? 'Operation failed');
    return res.data;
  }
}
