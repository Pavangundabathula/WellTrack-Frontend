import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

// ─── Request / Response shapes ────────────────────────────────────
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  userId: string;
  role: string;
  name: string;
}

// ─── JWT payload — matches your .NET AuthService claims ───────────
interface JwtPayload {
  sub?: string;
  exp: number;
  name?: string;
  role?: string;
  // ASP.NET Core long-form claim names
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'?: string;
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'welltrack_token';
  private readonly http     = inject(HttpClient);
  private readonly router   = inject(Router);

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
            localStorage.setItem(this.TOKEN_KEY, res.data.token);
          }
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.router.navigate(['/login']);
  }

  // ─── Token helpers ───────────────────────────────────────────────
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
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
}
