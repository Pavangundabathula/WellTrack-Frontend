import { Component, inject } from '@angular/core';
import { RouterLink }        from '@angular/router';
import { CommonModule }      from '@angular/common';
import { AuthService }       from '../../../core/services/auth';
import { NotificationBell } from '../../../features/notification/components/notification-bell/notification-bell';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, NotificationBell],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss'
})
export class Navbar {
  readonly auth  = inject(AuthService);

  get userName() { return this.auth.getCurrentName() || 'User'; }
  get userRole() { return this.auth.getCurrentRole() || ''; }
  get initial()  { return this.userName.charAt(0).toUpperCase(); }

  logout() {
    this.auth.logout();
  }
}