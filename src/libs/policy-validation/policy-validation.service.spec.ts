import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { PolicyValidationService } from './policy-validation.service';
import { ValidationSubmissionResponse } from './policy-validation.interface';

describe('PolicyValidationService', () => {
  let service: PolicyValidationService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PolicyValidationService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('validatePolicy()', () => {
    describe('length validation', () => {
      it('should return invalid for a policy number shorter than 9 digits', () => {
        const mockPolicyNumber = '12345679';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeFalse();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });

      it('should return invalid for a policy number longer than 9 digits', () => {
        const mockPolicyNumber = '12345678900';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeFalse();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });

      it('should return invalid for an empty string', () => {
        const mockPolicyNumber = '';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeFalse();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });
    });

    describe('numeric validation', () => {
      it('should return invalid for a 9-character non-numeric string', () => {
        const mockPolicyNumber = 'abc123def';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeFalse();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });

      it('should return invalid for a string containing special characters', () => {
        const mockPolicyNumber = '1234-5679';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeFalse();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });
    });

    describe('checksum validation', () => {
      it('should return valid for a policy number that passes the checksum', () => {
        // 345882865: positional sum = 231, 231 % 11 = 0
        const mockPolicyNumber = '345882865';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeTrue();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });

      it('should return invalid for a 9-digit number that fails the checksum', () => {
        // 345882866: positional sum = 232, 232 % 11 = 1
        const mockPolicyNumber = '345882866';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeFalse();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });

      it('should return valid for an all-zero policy number (checksum sum of 0 mod 11 = 0)', () => {
        const mockPolicyNumber = '000000000';
        const result = service.validatePolicy(mockPolicyNumber);
        expect(result.isValid).toBeTrue();
        expect(result.policyNumber).toBe(mockPolicyNumber);
      });
    });
  });

  describe('postPolicyResults()', () => {
    it('should POST the policy results to the API', () => {
      const policies = [{ policyNumber: '345882865', isValid: true }];
      const mockResponse: ValidationSubmissionResponse = { id: 1 };

      service.postPolicyResults(policies).subscribe((response) => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpTesting.expectOne((req) => req.method === 'POST' && req.url.includes('/posts'));
      expect(req.request.body).toEqual(policies);
      req.flush(mockResponse);
    });

    it('should include all provided policies in the request body', () => {
      const policies = [
        { policyNumber: '345882865', isValid: true },
        { policyNumber: '123456789', isValid: false },
      ];

      service.postPolicyResults(policies).subscribe();

      const req = httpTesting.expectOne((req) => req.method === 'POST');
      expect(req.request.body.length).toBe(2);
      req.flush({});
    });
  });
});
