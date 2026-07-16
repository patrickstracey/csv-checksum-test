import { inject, Injectable } from '@angular/core';
import { ValidatedPolicyInterface, ValidationSubmissionResponse } from './policy-validation.interface';
import { HttpClient } from '@angular/common/http';
import { ENVIRONMENT } from '@ocr-test/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PolicyValidationService {
  // Consts
  private readonly POLICY_NUMBER_LENGTH = 9;
  private readonly MOD_VALUE = 11;
  private readonly API_URL = `${ENVIRONMENT.API_URL}/posts`;

  // Services
  private readonly http = inject(HttpClient);

  // Make an API request to our back-end but return the resulting Observable so that the consuming entity can react to the outcome
  postPolicyResults(policyResult: ValidatedPolicyInterface[]): Observable<ValidationSubmissionResponse> {
    return this.http.post<ValidationSubmissionResponse>(this.API_URL, policyResult);
  }

  /* Takes a policy number and determines whether it is valid or not. Starts with a length and number type check, if those pass it delegates
  the remaining checksum validation to the isValidCheckSum() function.*/
  validatePolicy(policyNumber: string): ValidatedPolicyInterface {
    // Setup starting result object that defaults to validity being false
    const result: ValidatedPolicyInterface = {
      policyNumber: policyNumber,
      isValid: false,
    };

    // If the policy is not exactly 9 characters in length, it will be invalid, so return the invalid response
    if (policyNumber.length !== this.POLICY_NUMBER_LENGTH) {
      return result;
    }

    // If the policy is not a number, it will be invalid, so return the invalid response
    if (isNaN(Number(policyNumber))) {
      return result;
    }

    // Update our isValid boolean to the returned outcome of our checksum validation, then return the result object
    result.isValid = this.isValidCheckSum(policyNumber);
    return result;
  }

  // Validates a policy number by evaluating it against our checksum calculation as defined below.
  private isValidCheckSum(policyNumber: string): boolean {
    /* policy number: 3 4 5 8 8 2 8 6 5
    position names: d9 d8 d7 d6 d5 d4 d3 d2 d1
    checksum calculation: (d1+(2*d2)+(3*d3)+...+(9*d9)) mod 11 = 0 */
    let sum = 0;

    for (let idx = 0; idx < policyNumber.length; idx++) {
      // Convert each digit from string to numeric form
      const numericValue = Number(policyNumber[idx]);

      /* We can compute our dX value by subtracting the index (idx) from the number nine since policy numbers have nine
       values, and we have validated that number length within validatePolicy() function. So our dX value is (9 - index) */
      const positionalValue = numericValue * (9 - idx);
      sum += positionalValue;
    }

    // Check our remainder using our calculated sum and static mod value
    const remainder = sum % this.MOD_VALUE;

    // If we get a zero remainder, this is a valid checksum
    return remainder === 0;
  }
}
