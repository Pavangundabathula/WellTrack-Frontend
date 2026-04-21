import { Component, inject } from '@angular/core';
import { CommonModule }      from '@angular/common';
import { SpinnerService }    from '../../services/spinner.service';

@Component({
  selector:    'app-spinner',
  standalone:  true,
  imports:     [CommonModule],
  templateUrl: './spinner.html',
  styleUrl:    './spinner.scss',
})
export class Spinner {
  readonly spinner = inject(SpinnerService);
}
