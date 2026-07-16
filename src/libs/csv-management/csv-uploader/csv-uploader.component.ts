import { Component, computed, ElementRef, input, output, signal, viewChild, WritableSignal } from '@angular/core';
import { NgClass } from '@angular/common';

interface CsvValidateInterface {
  valid: boolean;
  content: string[] | null;
  filename: string;
  message: string;
}

@Component({
  selector: 'app-csv-uploader',
  imports: [NgClass],
  templateUrl: './csv-uploader.component.html',
  styleUrl: './csv-uploader.component.scss',
})
export class CsvUploaderComponent {
  // Inputs
  fileSizeLimitMb = input<number>(2);

  // Outputs
  protected csvResultProcess = output<string[][]>(); // a combined list of all our csv rows

  // Child components
  private hiddenFileInput = viewChild<ElementRef>('csvInput');

  // Component Managed Signals
  protected fileSizeLimitByte = computed(() => {
    return this.fileSizeLimitMb() * 1000000;
  });
  protected filesUploaded: WritableSignal<CsvValidateInterface[]> = signal([]);
  protected fileHovering = signal(false);

  /* Clears out all previously selected existing file data. We will explicitly allow this function to be publicly available to parent
  components so that they can write logic to reset the file results if needed to separately. */
  public resetFileResults() {
    this.csvResultProcess.emit([]);
    this.filesUploaded.set([]);

    // Ensure the value on the HTML input element also gets cleared
    const inputCheck = this.hiddenFileInput();
    if (inputCheck) {
      inputCheck.nativeElement.value = '';
    } else {
      console.warn('Attempted to access #csvInput element which does not exist');
    }
  }

  // On a drop event, attempt to read and process the 1+ files the user dropped into the uploader's dropzone
  protected onFileDrop(event: DragEvent) {
    event.preventDefault();
    const selectedFiles = event.dataTransfer?.files;

    if (selectedFiles && selectedFiles.length > 0) {
      this.processFileSelections(selectedFiles);
    }

    this.fileHovering.set(false);
  }

  // If the user selected 1+ files via the upload button/native file picker, process each file selected
  protected onFileSelected(event: Event) {
    const selectedFiles = (event.target as HTMLInputElement)?.files;

    if (selectedFiles && selectedFiles.length > 0) {
      this.processFileSelections(selectedFiles);
    }
  }

  /* Iterates over each provided file and reads them asynchronously. Converts each process into a js Promise and then waits
  for them all to resolve before combining them extracted csv rows into a single array via processResults().*/
  private processFileSelections(selectedFiles: FileList) {
    // We push each individual Promise into this array so that we can bulk process them once they are all complete via Promise.all()
    const asyncFileProcessing: Promise<CsvValidateInterface>[] = [];

    if (selectedFiles.length > 0) {
      for (let i = 0; i < selectedFiles.length; i++) {
        const fileValidation: Promise<CsvValidateInterface> = this.validateCsv(selectedFiles[i]);
        asyncFileProcessing.push(fileValidation);
      }

      Promise.all(asyncFileProcessing).then((allProcessedFiles) => {
        this.processResults(allProcessedFiles);
      });
    }
  }

  /* Checks to ensure the provided file has the correct file type, is below our maximum size and can be read to a text string. The
  function returns a promise that returns an object with the outcome even if the file is invalid. For this reason it should always
  resolve (and never reject), allowing you to check against the returned CsvValidateInterface directly. */
  private validateCsv(csvFile: File): Promise<CsvValidateInterface> {
    return new Promise((resolve, reject) => {
      // First validate filetype to ensure it is of type csv, resolve as invalid if this check fails
      if (csvFile.type !== 'text/csv') {
        const errorMessage = 'Not in a valid csv format.';
        const wrongFileResult: CsvValidateInterface = {
          valid: false,
          filename: csvFile.name,
          message: errorMessage,
          content: null,
        };

        resolve(wrongFileResult);
      }

      // Next, validate the file size against what has been defined as our maximum within the component, resolve as invalid if this check fails
      if (csvFile.size > this.fileSizeLimitByte()) {
        const sizeCalcMb = (csvFile.size / 1000000).toFixed(2); // Convert bytes to a readable MB format
        const errorMessage = `File is too large (${sizeCalcMb} MB). Max allowed is ${this.fileSizeLimitMb()} MB`;
        const tooLargeResult: CsvValidateInterface = {
          valid: false,
          filename: csvFile.name,
          message: errorMessage,
          content: null,
        };

        resolve(tooLargeResult);
      }

      // We have passed filetype and size validation, so let's begin reading the file asynchronously
      const reader = new FileReader();
      reader.onload = (uploadedFile: any) => {
        const fileResult = (uploadedFile.target as FileReader).result;

        if (typeof fileResult === 'string') {
          const csvRows = fileResult.split('\n');
          const validResult: CsvValidateInterface = {
            valid: true,
            filename: csvFile.name,
            message: 'File processed successfully',
            content: csvRows,
          };

          resolve(validResult);
        } else {
          // For some reason our readAsText did not return a string, denote that by resolving as invalid
          const unprocessableResult: CsvValidateInterface = {
            valid: false,
            filename: csvFile.name,
            message: 'Data could not be parsed',
            content: null,
          };
          resolve(unprocessableResult);
        }
      };
      reader.readAsText(csvFile);
    });
  }

  /* Takes the content from each file in the input array and combines their rows into an array of rows. The cells remain within their original
   row which is why this returns string[][] (an array of rows, each of which is an array of cells). Consuming components are expected to process
   these rows in the manner that aligns with their use case.*/
  private processResults(processedFiles: CsvValidateInterface[]) {
    const combinedRowResults: string[][] = [];
    const attemptResults: CsvValidateInterface[] = [];

    processedFiles.forEach((csvAttempt) => {
      attemptResults.push(csvAttempt);

      if (csvAttempt.valid && csvAttempt.content) {
        combinedRowResults.push(csvAttempt.content);
      }
    });

    // Push the files into our fileUploaded signal so we can display them to the user
    this.filesUploaded.set(attemptResults);

    // Emit our results so that components can hear and react to the newly combined data
    this.csvResultProcess.emit(combinedRowResults);
  }

  // This function enables/disables hover styles on the upload dropzone when the user drags files inside/outside it
  protected updateDragStyle(event: Event, enableHoverClass: boolean) {
    event.preventDefault();
    this.fileHovering.set(enableHoverClass);
  }
}
