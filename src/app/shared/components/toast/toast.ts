/**
 * Toast notifications are handled globally by ngx-toastr (configured in app.config.ts).
 * Use ToastService (src/app/shared/services/toast.service.ts) in your components.
 *
 * This file is intentionally minimal — it is kept so the folder is recognised
 * as a shared component and can be extended later (e.g. inline toasts).
 */
import { Component } from '@angular/core';

@Component({
  selector:   'app-toast',
  standalone: true,
  template:   '',   // ngx-toastr handles rendering, no template needed
})
export class Toast {}
