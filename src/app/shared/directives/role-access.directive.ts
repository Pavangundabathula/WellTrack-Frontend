import { Directive, Input, TemplateRef, ViewContainerRef, OnInit, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth';

/**
 * Structural directive — conditionally renders an element based on the user's role.
 *
 * Usage:
 *   <div *hasRole="'HR'">HR-only content</div>
 *   <div *hasRole="['HR', 'Admin']">HR or Admin content</div>
 */
@Directive({
  selector:   '[hasRole]',
  standalone: true,
})
export class HasRoleDirective implements OnInit {
  private templateRef     = inject(TemplateRef<unknown>);
  private viewContainer   = inject(ViewContainerRef);
  private auth            = inject(AuthService);

  private _allowedRoles: string[] = [];

  @Input()
  set hasRole(roles: string | string[]) {
    this._allowedRoles = Array.isArray(roles) ? roles : [roles];
  }

  ngOnInit(): void {
    const userRole = this.auth.getCurrentRole();
    if (this._allowedRoles.includes(userRole)) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    } else {
      this.viewContainer.clear();
    }
  }
}
