import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { PolicyValidationService } from '../policy-validation.service';
import { PolicyOcrReaderComponent } from './policy-ocr-reader.component';

describe('PolicyOcrReaderComponent', () => {
  let component: PolicyOcrReaderComponent;
  let fixture: ComponentFixture<PolicyOcrReaderComponent>;
  let policyValidationService: PolicyValidationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PolicyOcrReaderComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PolicyOcrReaderComponent);
    component = fixture.componentInstance;
    policyValidationService = TestBed.inject(PolicyValidationService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('initial state', () => {
    it('should initialize processedPolicies as an empty array', () => {
      expect(component.processedPolicies()).toEqual([]);
    });

    it('should initialize submissionStatus as PENDING', () => {
      expect(component.submissionStatus()).toBe((component as any).statusEnum.PENDING);
    });

    it('should initialize toolbarMessage as an empty string', () => {
      expect(component.toolbarMessage()).toBe('');
    });
  });

  describe('consolidateCsvRows()', () => {
    it('should validate each unique policy number extracted from the rows', () => {
      const validateSpy = spyOn(policyValidationService, 'validatePolicy').and.callThrough();
      component.consolidateCsvRows([['345882865,345882866']]);
      expect(validateSpy).toHaveBeenCalledTimes(2);
    });

    it('should deduplicate policy numbers across multiple row entries', () => {
      const validateSpy = spyOn(policyValidationService, 'validatePolicy').and.callThrough();
      component.consolidateCsvRows([['345882865', '345882865']]);
      expect(validateSpy).toHaveBeenCalledTimes(1);
    });

    it('should set processedPolicies with the validation results', () => {
      component.consolidateCsvRows([['345882865']]);
      expect(component.processedPolicies().length).toBe(1);
      expect(component.processedPolicies()[0].policyNumber).toBe('345882865');
    });

    it('should update toolbarMessage with the count of processed policy numbers', () => {
      component.consolidateCsvRows([['345882865,345882866']]);
      expect(component.toolbarMessage()).toContain('2 policy numbers processed');
    });

    it('should ignore empty and whitespace-only cells', () => {
      const validateSpy = spyOn(policyValidationService, 'validatePolicy').and.callThrough();
      component.consolidateCsvRows([['345882865', '', '   ']]);
      expect(validateSpy).toHaveBeenCalledTimes(1);
    });

    it('should split cells on newline characters as well as commas', () => {
      const validateSpy = spyOn(policyValidationService, 'validatePolicy').and.callThrough();
      component.consolidateCsvRows([['345882865\n345882866']]);
      expect(validateSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('submitPolicyValidation()', () => {
    it('should alert and not call the service when no policies have been processed', () => {
      const alertSpy = spyOn(window, 'alert');
      const postSpy = spyOn(policyValidationService, 'postPolicyResults');
      component.submitPolicyValidation();
      expect(alertSpy).toHaveBeenCalled();
      expect(postSpy).not.toHaveBeenCalled();
    });

    it('should set submissionStatus to INFLIGHT while awaiting a response', () => {
      component.processedPolicies.set([{ policyNumber: '345882865', isValid: true }]);
      spyOn(policyValidationService, 'postPolicyResults').and.returnValue(new Observable(() => {}));
      component.submitPolicyValidation();
      expect(component.submissionStatus()).toBe((component as any).statusEnum.INFLIGHT);
    });

    it('should set submissionStatus to SUCCESS and include the response id in toolbarMessage', () => {
      component.processedPolicies.set([{ policyNumber: '345882865', isValid: true }]);
      spyOn(policyValidationService, 'postPolicyResults').and.returnValue(of({ id: 42 }));
      component.submitPolicyValidation();
      expect(component.submissionStatus()).toBe((component as any).statusEnum.SUCCESS);
      expect(component.toolbarMessage()).toContain('42');
    });

    it('should set submissionStatus to ERROR and update toolbarMessage on a failed response', () => {
      component.processedPolicies.set([{ policyNumber: '345882865', isValid: true }]);
      spyOn(policyValidationService, 'postPolicyResults').and.returnValue(throwError(() => new Error('API error')));
      component.submitPolicyValidation();
      expect(component.submissionStatus()).toBe((component as any).statusEnum.ERROR);
      expect(component.toolbarMessage()).toBe('😰 Something went wrong processing this request. Please try again.');
    });
  });

  describe('resetPolicyReader()', () => {
    it('should reset processedPolicies to an empty array', () => {
      component.processedPolicies.set([{ policyNumber: '345882865', isValid: true }]);
      component.resetPolicyReader();
      expect(component.processedPolicies()).toEqual([]);
    });

    it('should reset submissionStatus to PENDING', () => {
      component.submissionStatus.set((component as any).statusEnum.SUCCESS);
      component.resetPolicyReader();
      expect(component.submissionStatus()).toBe((component as any).statusEnum.PENDING);
    });

    it('should reset toolbarMessage to an empty string', () => {
      component.toolbarMessage.set('some message');
      component.resetPolicyReader();
      expect(component.toolbarMessage()).toBe('');
    });

    it('should call resetFileResults on the csv upload child component', () => {
      const csvUploader = component.csvUploadComponent();
      const resetSpy = spyOn(csvUploader!, 'resetFileResults');
      component.resetPolicyReader();
      expect(resetSpy).toHaveBeenCalled();
    });
  });
});
