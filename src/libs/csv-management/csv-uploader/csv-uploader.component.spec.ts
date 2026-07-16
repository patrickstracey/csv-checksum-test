import { ComponentFixture, fakeAsync, flushMicrotasks, TestBed } from '@angular/core/testing';

import { CsvUploaderComponent } from './csv-uploader.component';

function createMockFile(name: string, type: string, sizeBytes: number): File {
  return new File(['a'.repeat(sizeBytes)], name, { type });
}

function createMockFileList(files: File[]): FileList {
  const dt = new DataTransfer();
  files.forEach((f) => dt.items.add(f));
  return dt.files;
}

function triggerOnload(reader: FileReader, result: string | ArrayBuffer): void {
  reader.onload!({ target: { result } } as any);
}

describe('CsvUploaderComponent', () => {
  let component: CsvUploaderComponent;
  let fixture: ComponentFixture<CsvUploaderComponent>;
  let readerInstances: FileReader[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CsvUploaderComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CsvUploaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  beforeEach(() => {
    readerInstances = [];
    spyOn(FileReader.prototype, 'readAsText').and.callFake(function (this: FileReader) {
      readerInstances.push(this);
    });
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('fileSizeLimitMb input', () => {
    it('should default to 2', () => {
      expect(component.fileSizeLimitMb()).toBe(2);
    });

    it('should reflect a custom value', () => {
      fixture.componentRef.setInput('fileSizeLimitMb', 5);
      expect(component.fileSizeLimitMb()).toBe(5);
    });
  });

  describe('fileSizeLimitByte computed', () => {
    it('should compute 2,000,000 bytes from the default 2 MB limit', () => {
      expect((component as any).fileSizeLimitByte()).toBe(2_000_000);
    });

    it('should recompute when fileSizeLimitMb changes', () => {
      fixture.componentRef.setInput('fileSizeLimitMb', 5);
      expect((component as any).fileSizeLimitByte()).toBe(5_000_000);
    });
  });

  describe('resetFileResults()', () => {
    it('should emit an empty array via csvResultProcess', () => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      component.resetFileResults();
      expect(emitSpy).toHaveBeenCalledWith([]);
    });

    it('should reset filesUploaded signal to an empty array', () => {
      (component as any).filesUploaded.set([{ valid: true, content: ['row'], filename: 'test.csv', message: 'ok' }]);
      component.resetFileResults();
      expect((component as any).filesUploaded()).toEqual([]);
    });

    it('should clear the native file input value', () => {
      const input = fixture.nativeElement.querySelector('#csv-input-hidden') as HTMLInputElement;
      Object.defineProperty(input, 'value', { writable: true, value: 'C:\\fakepath\\test.csv' });
      component.resetFileResults();
      expect(input.value).toBe('');
    });
  });

  describe('updateDragStyle()', () => {
    it('should call preventDefault on the event', () => {
      const mockEvent = { preventDefault: jasmine.createSpy() } as any;
      (component as any).updateDragStyle(mockEvent, false);
      expect(mockEvent.preventDefault).toHaveBeenCalled();
    });

    it('should set fileHovering to true', () => {
      const mockEvent = { preventDefault: jasmine.createSpy() } as any;
      (component as any).updateDragStyle(mockEvent, true);
      expect((component as any).fileHovering()).toBeTrue();
    });

    it('should set fileHovering to false', () => {
      (component as any).fileHovering.set(true);
      const mockEvent = { preventDefault: jasmine.createSpy() } as any;
      (component as any).updateDragStyle(mockEvent, false);
      expect((component as any).fileHovering()).toBeFalse();
    });
  });

  describe('onFileDrop()', () => {
    it('should call preventDefault', () => {
      const mockEvent = { preventDefault: jasmine.createSpy(), dataTransfer: { files: createMockFileList([]) } } as any;
      (component as any).onFileDrop(mockEvent);
      expect(mockEvent.preventDefault).toHaveBeenCalled();
    });

    it('should set fileHovering to false', () => {
      (component as any).fileHovering.set(true);
      const mockEvent = { preventDefault: jasmine.createSpy(), dataTransfer: { files: createMockFileList([]) } } as any;
      (component as any).onFileDrop(mockEvent);
      expect((component as any).fileHovering()).toBeFalse();
    });

    it('should not trigger emission when dataTransfer has no files', () => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const mockEvent = { preventDefault: jasmine.createSpy(), dataTransfer: { files: createMockFileList([]) } } as any;
      (component as any).onFileDrop(mockEvent);
      expect(emitSpy).not.toHaveBeenCalled();
    });

    it('should process files when dataTransfer contains files', fakeAsync(() => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file = createMockFile('test.csv', 'text/csv', 50);
      const mockEvent = {
        preventDefault: jasmine.createSpy(),
        dataTransfer: { files: createMockFileList([file]) },
      } as any;

      (component as any).onFileDrop(mockEvent);

      triggerOnload(readerInstances[0], 'col1,col2\nval1,val2');
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalled();
    }));
  });

  describe('onFileSelected()', () => {
    it('should not trigger emission when event has no files', () => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      (component as any).onFileSelected({ target: { files: null } } as any);
      expect(emitSpy).not.toHaveBeenCalled();
    });

    it('should process files when the event target contains files', fakeAsync(() => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file = createMockFile('test.csv', 'text/csv', 50);
      (component as any).onFileSelected({ target: { files: createMockFileList([file]) } } as any);

      triggerOnload(readerInstances[0], 'col1,col2\nval1,val2');
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalled();
    }));
  });

  describe('file validation', () => {
    it('should mark a non-csv file as invalid and emit no rows', fakeAsync(() => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file = createMockFile('test.txt', 'text/plain', 100);
      (component as any).onFileSelected({ target: { files: createMockFileList([file]) } } as any);
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalledWith([]);
      expect((component as any).filesUploaded()[0].valid).toBeFalse();
    }));

    it('should mark an oversized csv file as invalid', fakeAsync(() => {
      fixture.componentRef.setInput('fileSizeLimitMb', 1);
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file = createMockFile('big.csv', 'text/csv', 2_000_000);
      (component as any).onFileSelected({ target: { files: createMockFileList([file]) } } as any);
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalledWith([]);
      expect((component as any).filesUploaded()[0].valid).toBeFalse();
    }));

    it('should emit parsed rows for a valid csv file', fakeAsync(() => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file = createMockFile('valid.csv', 'text/csv', 50);
      (component as any).onFileSelected({ target: { files: createMockFileList([file]) } } as any);

      triggerOnload(readerInstances[0], 'col1,col2\nval1,val2');
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalledWith([['col1,col2', 'val1,val2']]);
      expect((component as any).filesUploaded()[0].valid).toBeTrue();
    }));

    it('should mark a file as invalid when FileReader returns a non-string result', fakeAsync(() => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file = createMockFile('valid.csv', 'text/csv', 50);
      (component as any).onFileSelected({ target: { files: createMockFileList([file]) } } as any);

      triggerOnload(readerInstances[0], new ArrayBuffer(8));
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalledWith([]);
      expect((component as any).filesUploaded()[0].valid).toBeFalse();
    }));

    it('should combine rows from multiple valid csv files into a single emission', fakeAsync(() => {
      const emitSpy = spyOn((component as any).csvResultProcess, 'emit');
      const file1 = createMockFile('a.csv', 'text/csv', 10);
      const file2 = createMockFile('b.csv', 'text/csv', 10);
      (component as any).onFileSelected({ target: { files: createMockFileList([file1, file2]) } } as any);

      triggerOnload(readerInstances[0], 'a1\na2');
      triggerOnload(readerInstances[1], 'b1\nb2');
      flushMicrotasks();

      expect(emitSpy).toHaveBeenCalledWith([
        ['a1', 'a2'],
        ['b1', 'b2'],
      ]);
    }));
  });
});
