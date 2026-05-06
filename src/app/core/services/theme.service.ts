import { Injectable, signal, computed, effect } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {

  private readonly _theme = signal<'light' | 'dark'>(
    (localStorage.getItem('wt-theme') as 'light' | 'dark') ?? 'light'
  );

  /** Readonly signal — use in templates */
  readonly theme  = this._theme.asReadonly();
  readonly isDark = computed(() => this._theme() === 'dark');

  constructor() {
    // Reactively apply theme to <html> and persist whenever signal changes
    effect(() => {
      const t = this._theme();
      document.documentElement.setAttribute('data-bs-theme', t);
      localStorage.setItem('wt-theme', t);
    });
  }

  toggle(): void {
    this._theme.update(t => (t === 'light' ? 'dark' : 'light'));
  }
}
