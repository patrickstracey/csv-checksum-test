import { Component } from '@angular/core';
import { PolicyOcrReaderComponent } from '@ocr-test/policy-validation';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  standalone: true,
  imports: [PolicyOcrReaderComponent],
})
export class AppComponent {
  title = 'csv-checksum-test';
}
