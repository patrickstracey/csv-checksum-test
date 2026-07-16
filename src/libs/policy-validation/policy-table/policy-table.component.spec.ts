import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PolicyTableComponent } from './policy-table.component';

describe('PolicyTableComponent', () => {
  let component: PolicyTableComponent;
  let fixture: ComponentFixture<PolicyTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PolicyTableComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PolicyTableComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('processedPolicies', []);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('empty state', () => {
    it('should render the empty-state row when processedPolicies is empty', () => {
      const emptyCell = fixture.nativeElement.querySelector('td[colspan="3"]') as HTMLTableCellElement;
      expect(emptyCell).toBeTruthy();
      expect(emptyCell.textContent).toContain('No policy numbers provided');
    });

    it('should not render any policy rows when processedPolicies is empty', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows.length).toBe(0);
    });
  });

  describe('with policies', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('processedPolicies', [
        { policyNumber: '345882865', isValid: true },
        { policyNumber: '345882866', isValid: false },
      ]);
      fixture.detectChanges();
    });

    it('should render one row per policy', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows.length).toBe(2);
    });

    it('should not render the empty-state row when policies are present', () => {
      const emptyCell = fixture.nativeElement.querySelector('td[colspan="3"]');
      expect(emptyCell).toBeNull();
    });

    it('should display a 1-based index in the first column of each row', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows[0].cells[0].textContent.trim()).toBe('1');
      expect(rows[1].cells[0].textContent.trim()).toBe('2');
    });

    it('should display the policy number in the second column', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows[0].cells[1].textContent.trim()).toBe('345882865');
      expect(rows[1].cells[1].textContent.trim()).toBe('345882866');
    });

    it('should apply the valid-policy CSS class to rows where isValid is true', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows[0].classList).toContain('valid-policy');
      expect(rows[1].classList).not.toContain('valid-policy');
    });

    it('should display "Valid" text for valid policies', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows[0].cells[2].textContent).toContain('Valid');
    });

    it('should display "Error" text for invalid policies', () => {
      const rows = fixture.nativeElement.querySelectorAll('tr.policy-row');
      expect(rows[1].cells[2].textContent).toContain('Error');
    });
  });

  describe('processedPolicies input', () => {
    it('should re-render the table when the input is updated', () => {
      fixture.componentRef.setInput('processedPolicies', [{ policyNumber: '345882865', isValid: true }]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('tr.policy-row').length).toBe(1);

      fixture.componentRef.setInput('processedPolicies', [
        { policyNumber: '345882865', isValid: true },
        { policyNumber: '345882866', isValid: false },
      ]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('tr.policy-row').length).toBe(2);
    });
  });
});
