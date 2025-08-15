import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, map } from 'rxjs/operators';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import {jwtDecode} from 'jwt-decode';

export interface LoginRequest { email: string; password: string; }
export interface LoginResponse { token: string; }
type DecodedToken = {
  sub?: string;
  email?: string;
  name?: string;
  preferred_username?: string;
  roles?: string[] | string;
  role?: string | string[];
  authorities?: string[] | string;
  exp?: number;
  [key: string]: any;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private tokenSig = signal<string | null>(this.getTokenFromStorage());

  readonly isLoggedIn = computed(() => !!this.tokenSig());

  constructor(private http: HttpClient) {}
  readonly username = computed(() => this.extractUsernameFromToken(this.tokenSig()));
  readonly role = computed(() => this.extractRoleFromToken(this.tokenSig()));

  private baseUrl = `${environment.apiUrl}/auth`;

  login(data: LoginRequest): Observable<void> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, data).pipe(
      tap(res => this.setToken(res.token)),
      map(() => void 0)
    );
  }

  logout(): void {
    this.clearToken();
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  get token(): string | null {
    return this.tokenSig();
  }

  // Helpers
  private setToken(token: string) {
    if (this.isBrowser()) {
      localStorage.setItem(this.TOKEN_KEY, token);
      this.tokenSig.set(token);
    }
  }

  private clearToken() {
    if (this.isBrowser()) {
      localStorage.removeItem(this.TOKEN_KEY);
      this.tokenSig.set(null);
    }
  }

  private getTokenFromStorage(): string | null {
    if (this.isBrowser()) {
      return localStorage.getItem(this.TOKEN_KEY);
    }
    return null;
  }

  private decodeToken(token: string | null): DecodedToken | null {
    if (!token) return null;
    try {
      return jwtDecode<DecodedToken>(token);
    } catch {
      return null;
    }
  }

  
  
  private extractUsernameFromToken(token: string | null): string | null {
    const d = this.decodeToken(token);
    if (!d) return null;
    return (d.preferred_username ?? d.name ?? d.email ?? d.sub) ?? null;
  }

  
  private extractRoleFromToken(token: string | null): string | null {
    const d = this.decodeToken(token);
    if (!d) return null;

    const candidate = d.roles ?? d.role ?? d.authorities ?? d['role'] ?? d['roles'];
    if (!candidate) return null;

    if (Array.isArray(candidate) && candidate.length > 0) return String(candidate[0]);
    if (typeof candidate === 'string') {      
      if (candidate.includes(',')) return candidate.split(',')[0].trim();
      return candidate;
    }
    return null;
  }
}