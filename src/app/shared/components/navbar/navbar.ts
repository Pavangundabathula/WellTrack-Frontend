import { Component, inject } from '@angular/core';
import { RouterLink }        from '@angular/router';
import { CommonModule }      from '@angular/common';
import { AuthService }       from '../../../core/services/auth';

@Component({
  selector:    'app-navbar',
  standalone:  true,
  imports:     [RouterLink, CommonModule],
  templateUrl: './navbar.html',
  styleUrl:    './navbar.scss',
})
export class Navbar {
  readonly auth = inject(AuthService);

  get userName(): string { return this.auth.getCurrentName(); }
  get userRole():  string { return this.auth.getCurrentRole();  }
  get initial():   string { return this.userName.charAt(0).toUpperCase() || 'U'; }

  logout(): void { this.auth.logout(); }
}
