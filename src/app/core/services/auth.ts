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
            this.setCookie(this.TOKEN_KEY, res.data.token, 8);
            this.notificationService.startPolling();              // ← add
            this.notificationService.loadAll().subscribe();       // ← initial load
          }
        })
      );
  }

  logout(): void {
    // Always delete cookie locally (so user is logged out even if API fails)
    // Then fire the API call to record the audit log on backend
    this.http
      .post<ApiResponse<string>>(`${environment.apiUrl}/api/v1/auth/logout`, {})
      .subscribe({
        next:     () => this.finishLogout(),
        error:    () => this.finishLogout(),  // even if API fails, log out locally
        complete: () => { /* handled above */ }
      });
  }

  private finishLogout(): void {
    this.notificationService.stopPolling();
    this.deleteCookie(this.TOKEN_KEY);
    this.router.navigate(['/login']);
  }

  // ─── Token helpers ───────────────────────────────────────────────
  getToken(): string | null {
    return this.getCookie(this.TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return decoded.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  // ─── Current user info ───────────────────────────────────────────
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

  // ─── Cookie helpers ──────────────────────────────────────────────
  private setCookie(name: string, value: string, hours: number): void {
    const expires = new Date();
    expires.setTime(expires.getTime() + hours * 60 * 60 * 1000);

    const secureFlag = environment.production ? ';Secure' : '';

    document.cookie =
      `${name}=${encodeURIComponent(value)}` +
      `;expires=${expires.toUTCString()}` +
      `;path=/` +
      `;SameSite=Strict` +
      secureFlag;
  }

  private getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
    return match ? decodeURIComponent(match[2]) : null;
  }

  private deleteCookie(name: string): void {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;SameSite=Strict`;
  }
}