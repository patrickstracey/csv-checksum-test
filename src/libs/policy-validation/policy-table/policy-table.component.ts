import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ValidatedPolicyInterface } from '../policy-validation.interface';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-policy-table',
  imports: [NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './policy-table.component.html',
  styleUrl: './policy-table.component.scss',
})
export class PolicyTableComponent {
  processedPolicies = input.required<ValidatedPolicyInterface[]>();
}
