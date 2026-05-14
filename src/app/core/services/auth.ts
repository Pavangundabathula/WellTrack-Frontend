import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { JwtPayload } from '../models/jwt-payload.model';
import { LoginRequest, LoginResponse } from '../../features/identity/models/login.model';
import { NotificationService } from '../../features/notification/services/notification';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'welltrack_token';
  private readonly http      = inject(HttpClient);
  private readonly router    = inject(Router);
  private notificationService = inject(NotificationService);

  // ─── Auth actions ────────────────────────────────────────────────
  login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.http
      .post<ApiResponse<LoginResponse>>(
        `${environment.apiUrl}/api/v1/auth/login`,
        credentials
      )
      .pipe(
        tap((res) => {
          if (res.succeeded && res.data?.token) {
            this.setToken(res.data.token);
            this.notificationService.startPolling();
            this.notificationService.loadAll().subscribe();
          }
        })
      );
  }

  logout(): void {
    // Always clear locally (so user is logged out even if API fails)
    // Fire the API call to record the audit log on backend
    this.http
      .post<ApiResponse<string>>(`${environment.apiUrl}/api/v1/auth/logout`, {})
      .subscribe({
        next:  () => this.finishLogout(),
        error: () => this.finishLogout(),
      });
  }

  private finishLogout(): void {
    this.notificationService.stopPolling();
    this.clearToken();
    this.router.navigate(['/login']);
  }

  // ─── Token helpers (localStorage) ────────────────────────────────
  private setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private clearToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      // Auto-clear expired tokens so stale state doesn't linger.
      if (decoded.exp * 1000 <= Date.now()) {
        this.clearToken();
        return false;
      }
      return true;
    } catch {
      this.clearToken();
      return false;
    }
  }

  // ─── Current user info (decoded from JWT) ────────────────────────
  private decode(): JwtPayload | null {
    const token = this.getToken();
    if (!token) return null;
    try { return jwtDecode<JwtPayload>(token); }
    catch { return null; }
  }

  getCurrentUserId(): string {
    const d = this.decode();
    return (
      d?.sub ??
      d?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
      ''
    );
  }

  getCurrentRole(): string {
    const d = this.decode();
    return (
      d?.role ??
      d?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ??
      ''
    );
  }

  getCurrentName(): string {
    const d = this.decode();
    return (
      d?.name ??
      d?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
      'User'
    );
  }

  // ─── Role helpers ────────────────────────────────────────────────
  isHROrAdmin(): boolean {
    const r = this.getCurrentRole();
    return r === 'HR' || r === 'Admin';
  }
  isCoach():    boolean { return this.getCurrentRole() === 'Coach';    }
  isEmployee(): boolean { return this.getCurrentRole() === 'Employee'; }
  isAdmin():    boolean { return this.getCurrentRole() === 'Admin';    }
}