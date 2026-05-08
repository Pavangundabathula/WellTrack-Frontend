import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth';

interface NavLink {
  label: string;
  icon:  string;
  route: string;
}

interface NavSection {
  title: string;
  links: NavLink[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})
export class Sidebar {
  private auth = inject(AuthService);

  get userRole() { return this.auth.getCurrentRole() || ''; }

  // ── Sidebar sections per role ───────────────────────────────
  sections(): NavSection[] {
    switch (this.userRole) {

      case 'Admin':
        return [
          {
            title: 'Overview',
            links: [
              { label: 'Dashboard',  icon: 'bi-speedometer2', route: '/dashboard' }
            ]
          },
          {
            title: 'User Management',
            links: [
              { label: 'All Users',     icon: 'bi-people',       route: '/identity/users' },
              { label: 'Audit Logs',    icon: 'bi-shield-check', route: '/identity/audit-logs' }
            ]
          },
          {
            title: 'Programs',
            links: [
              { label: 'Programs',   icon: 'bi-calendar-event', route: '/wellness/programs' },
              { label: 'Activities', icon: 'bi-list-task',      route: '/wellness/activities' }
            ]
          },
          {
            // Admin = oversight. Labels read as governance actions, not navigation.
            title: 'Compliance Oversight',
            links: [
              { label: 'Policy Management', icon: 'bi-file-earmark-lock', route: '/compliance/policies' },
              { label: 'Audit Approvals',   icon: 'bi-patch-check',       route: '/compliance/audits'   },
              { label: 'Issue Oversight',   icon: 'bi-eye',               route: '/compliance/records'  }
            ]
          },
          {
            title: 'Insights',
            links: [
              { label: 'Reports',       icon: 'bi-graph-up', route: '/reporting'      },
              { label: 'Notifications', icon: 'bi-bell',     route: '/notifications'  }
            ]
          }
        ];

      case 'HR':
        return [
          {
            title: 'Overview',
            links: [
              { label: 'Dashboard', icon: 'bi-speedometer2', route: '/dashboard' }
            ]
          },
          {
            title: 'Wellness Programs',
            links: [
              { label: 'Programs',   icon: 'bi-calendar-event', route: '/wellness/programs' },
              { label: 'Activities', icon: 'bi-list-task',      route: '/wellness/activities' }
            ]
          },
          {
            title: 'Engagement',
            links: [
              { label: 'Engagement Tracker', icon: 'bi-heart-pulse', route: '/engagement' },
              { label: 'Feedback',           icon: 'bi-chat-dots',   route: '/engagement/feedback' }
            ]
          },
          {
            // HR = resolver. Labels emphasize the action they take on issues.
            title: 'Compliance',
            links: [
              { label: 'Policies (Reference)', icon: 'bi-file-earmark-text', route: '/compliance/policies' },
              { label: 'Resolve Issues',       icon: 'bi-clipboard-check',   route: '/compliance/records'  }
            ]
          },
          {
            title: 'Insights',
            links: [
              { label: 'Reports',       icon: 'bi-graph-up', route: '/reporting'     },
              { label: 'Notifications', icon: 'bi-bell',     route: '/notifications' }
            ]
          }
        ];

      case 'Coach':
        return [
          {
            title: 'Overview',
            links: [
              { label: 'Dashboard', icon: 'bi-speedometer2', route: '/dashboard' }
            ]
          },
          {
            title: 'My Work',
            links: [
              { label: 'My Activities', icon: 'bi-list-task', route: '/wellness/activities' }
            ]
          },
          {
            title: 'Engagement',
            links: [
              { label: 'Feedback',      icon: 'bi-chat-dots', route: '/engagement/feedback' },
              { label: 'Notifications', icon: 'bi-bell',      route: '/notifications' }
            ]
          }
        ];

      case 'ComplianceOfficer':
        return [
          {
            title: 'Overview',
            links: [
              { label: 'Dashboard', icon: 'bi-speedometer2', route: '/dashboard' }
            ]
          },
          {
            // CO = operator. Labels read as the work they do day-to-day.
            title: 'My Compliance Work',
            links: [
              { label: 'Policies (Reference)', icon: 'bi-file-earmark-text', route: '/compliance/policies' },
              { label: 'My Audits',            icon: 'bi-shield-check',      route: '/compliance/audits'   },
              { label: 'Report Issues',        icon: 'bi-clipboard-plus',    route: '/compliance/records'  }
            ]
          },
          {
            title: 'Insights',
            links: [
              { label: 'Reports',       icon: 'bi-graph-up', route: '/reporting' },
              { label: 'Notifications', icon: 'bi-bell',     route: '/notifications' }
            ]
          }
        ];

      case 'Employee':
      default:
        return [
          {
            title: 'Overview',
            links: [
              { label: 'Dashboard', icon: 'bi-speedometer2', route: '/dashboard' }
            ]
          },
          {
            title: 'Wellness',
            links: [
              { label: 'Programs',   icon: 'bi-calendar-event', route: '/wellness/programs' },
              { label: 'Activities', icon: 'bi-list-task',      route: '/wellness/activities' }
            ]
          },
          {
            title: 'My Progress',
            links: [
              { label: 'My Goals',         icon: 'bi-bullseye', route: '/participation/goals' },
              { label: 'My Participation', icon: 'bi-activity', route: '/participation/my' }
            ]
          },
          {
            title: 'Engagement',
            links: [
              { label: 'Feedback',      icon: 'bi-chat-dots', route: '/engagement/feedback' },
              { label: 'Notifications', icon: 'bi-bell',      route: '/notifications' }
            ]
          }
        ];
    }
  }
}