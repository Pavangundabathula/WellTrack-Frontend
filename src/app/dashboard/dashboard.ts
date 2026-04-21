import { Component, inject } from '@angular/core';
import { RouterLink }        from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { AuthService }       from '../core/services/auth';
imports: [RouterLink]
@Component({
  selector:    'app-dashboard',
  standalone:  true,
  imports:     [RouterLink, CommonModule, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl:    './dashboard.scss',
})
export class Dashboard {
  readonly auth = inject(AuthService);

  get userName(): string { return this.auth.getCurrentName(); }
  get userRole():  string { return this.auth.getCurrentRole();  }
  get isHROrAdmin(): boolean { return this.auth.isHROrAdmin(); }

  readonly today = new Date();

  /** Quick-action cards shown to every logged-in user */
  readonly quickActions = [
    { label: 'My Goals',        icon: 'bi-bullseye',              route: '/participation/goals',            color: 'text-primary'  },
    { label: 'Wellness Programs', icon: 'bi-activity',            route: '/wellness',                       color: 'text-success'  },
    { label: 'My Participation', icon: 'bi-person-check',         route: '/participation',                  color: 'text-info'     },
    { label: 'Tracker',          icon: 'bi-bar-chart-line',       route: '/engagement/tracker',             color: 'text-warning'  },
    { label: 'Notifications',    icon: 'bi-bell',                 route: '/notifications',                  color: 'text-secondary'},
    { label: 'My Profile',       icon: 'bi-person-circle',        route: '/identity/profile',               color: 'text-dark'     },
  ];

  /** Admin/HR-only quick actions */
  readonly adminActions = [
    { label: 'Compliance',  icon: 'bi-shield-check',              route: '/compliance',  color: 'text-danger'  },
    { label: 'Reports',     icon: 'bi-file-earmark-bar-graph',    route: '/reporting',   color: 'text-primary' },
  ];
}
