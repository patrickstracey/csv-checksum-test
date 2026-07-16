import { ChangeDetectionStrategy, Component, inject, signal, viewChild, WritableSignal } from '@angular/core';
import { CsvUploaderComponent } from '@ocr-test/csv-management';
import { ValidatedPolicyInterface } from '../policy-validation.interface';
import { PolicyValidationService } from '../policy-validation.service';
import { PolicyTableComponent } from '../policy-table/policy-table.component';
import { ActionBarComponent, LoadingSpinnerComponent } from '@ocr-test/ui';

enum PolicySubmissionStatus {
  SUCCESS = 'success',
  ERROR = 'error',
  INFLIGHT = 'inflight',
  PENDING = 'pending',
}

@Component({
  selector: 'app-policy-ocr-reader',
  imports: [CsvUploaderComponent, PolicyTableComponent, ActionBarComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './policy-ocr-reader.component.html',
  styleUrl: './policy-ocr-reader.component.scss',
})
export class PolicyOcrReaderComponent {
  // Enums
  protected readonly statusEnum = PolicySubmissionStatus;

  // Services
  private readonly policyValidationService = inject(PolicyValidationService);

  // Child Components
  readonly csvUploadComponent = viewChild<CsvUploaderComponent>('csvUploader');

  // Component managed signals
  processedPolicies: WritableSignal<ValidatedPolicyInterface[]> = signal([]);
  submissionStatus: WritableSignal<PolicySubmissionStatus> = signal(this.statusEnum.PENDING);
  toolbarMessage: WritableSignal<string> = signal('');

  consolidateCsvRows(csvRows: string[][]) {
    // If we received a csv with no rows (like on a reset event), just break out of the function logic and reset our component
    if (csvRows.length < 1) {
      this.resetComponentVariables();
      return;
    }

    // Put our results in a Set to ensure we get no duplicate policy numbers
    const policyNumbers = this.extractUniqueValues(csvRows);

    // If we didn't receive any unique policy numbers to validate, alert the end user and bail out of the function
    if (policyNumbers.size < 1) {
      alert('CSV has no values to validate. Please check your files and re-upload');
      return;
    }

    // Validate each policy number into a standardized result
    const policyValidationResults = this.validateEachPolicyNumber(policyNumbers);

    // Update our UI signals
    this.processedPolicies.set(policyValidationResults);
    this.toolbarMessage.set(
      `${policyValidationResults.length} policy numbers processed, duplicate numbers have been removed.`,
    );
  }

  submitPolicyValidation() {
    const currentResults = this.processedPolicies();

    if (currentResults.length < 1) {
      alert('Please upload a csv with results before attempting to submit');
      return;
    }

    this.submissionStatus.set(PolicySubmissionStatus.INFLIGHT);
    this.policyValidationService.postPolicyResults(currentResults).subscribe({
      next: (success) => {
        this.submissionStatus.set(this.statusEnum.SUCCESS);
        this.toolbarMessage.set(`🎉 Submission successful - Response ID: ${success.id} 🎉`);
      },
      error: () => {
        this.toolbarMessage.set('😰 Something went wrong processing this request. Please try again.');
        this.submissionStatus.set(this.statusEnum.ERROR);
      },
    });
  }

  resetPolicyReader() {
    // Call the reset mechanism in the child csv upload component
    this.csvUploadComponent()?.resetFileResults();
    this.resetComponentVariables();
  }

  private resetComponentVariables() {
    // Update our local signals
    this.submissionStatus.set(this.statusEnum.PENDING);
    this.toolbarMessage.set('');
    this.processedPolicies.set([]);
  }

  /* Pulls each csv cell value out of each row and confirms that the cells is not empty. It combines each cell with data into a
   * single Set to ensure we get no duplicate values in our list of final results. */
  private extractUniqueValues(csvRows: string[][]): Set<string> {
    const result = new Set<string>();
    // Iterate over each row, which will be an array of values
    csvRows.forEach((row) => {
      // All we need to do in here is iterate over each cell per row
      row.forEach((fullRow) => {
        // Separate our row string into an array based on comma and new line characters
        const rowCells = fullRow.split(/[\n,]+/);

        rowCells.forEach((cellValue) => {
          // Ensure any empty cells do not get included into our list of results
          const trimmedValue = cellValue.trim();
          if (trimmedValue) {
            result.add(trimmedValue);
          }
        });
      });
    });

    return result;
  }

  /* Delegates the validation of each policy number to the policyValidationService and returns the results of each number
   * as a single array that we can later use to display in our results table.*/
  private validateEachPolicyNumber(policyNumbers: Set<string>): ValidatedPolicyInterface[] {
    const results: ValidatedPolicyInterface[] = [];

    policyNumbers.forEach((policy) => {
      const policyValidation = this.policyValidationService.validatePolicy(policy);
      results.push(policyValidation);
    });

    return results;
  }
}
