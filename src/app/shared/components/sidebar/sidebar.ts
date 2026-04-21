import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule }                 from '@angular/common';
import { AuthService }                  from '../../../core/services/auth';

@Component({
  selector:    'app-sidebar',
  standalone:  true,
  imports:     [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './sidebar.html',
  styleUrl:    './sidebar.scss',
})
export class Sidebar {
  readonly auth = inject(AuthService);

  get isHROrAdmin(): boolean { return this.auth.isHROrAdmin(); }
  get isCoach():     boolean { return this.auth.isCoach();     }
}
