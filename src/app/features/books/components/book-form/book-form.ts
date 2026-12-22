import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { Book } from '../../../../shared/models/book';

export type BookFormValue = Omit<Book, 'id'>;
export type BookDialogResult = BookFormValue & { id?: string };

const ISBN_PATTERN = /^(?:(?:\d[-\s]?){9}[\dXx]|(?:\d[-\s]?){13})$/;
const URL_PATTERN = /^https?:\/\/.+\..+/;

export const BOOK_GENRES = [
  'Fiction',
  'Classic Fiction',
  'Non-Fiction',
  'Science Fiction',
  'Fantasy',
  'Mystery',
  'Thriller',
  'Romance',
  'Horror',
  'Biography',
  'History',
  'Science',
  'Technology',
  'Software Engineering',
  'Psychology',
  'Self-Help',
  'Children',
  'Other',
];

function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

@Component({
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatDatepickerModule,
  ],
  selector: 'app-book-form',
  templateUrl: './book-form.html',
  styleUrl: './book-form.scss',
})
export class BookForm {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<BookForm, BookDialogResult>);
  private readonly data: Book | null = inject(MAT_DIALOG_DATA, { optional: true }) ?? null;

  readonly genres = BOOK_GENRES;

  bookForm = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
    isbn: ['', [Validators.required, Validators.pattern(ISBN_PATTERN)]],
    authorName: ['', [Validators.required]],
    price: [0, [Validators.required, Validators.min(0)]],
    genre: ['', [Validators.required]],
    published: this.fb.control<Date | null>(null, [Validators.required]),
    description: [''],
    pageCount: this.fb.control<number | null>(null, [Validators.min(1)]),
    coverImageUrl: ['', [Validators.pattern(URL_PATTERN)]],
  });

  readonly isFormValid = toSignal(
    this.bookForm.statusChanges.pipe(map((status) => status === 'VALID')),
    { initialValue: this.bookForm.valid },
  );

  get isEditMode(): boolean {
    return this.data !== null;
  }

  constructor() {
    if (this.data) {
      this.bookForm.patchValue({
        title: this.data.title,
        isbn: this.data.isbn,
        authorName: this.data.authorName,
        price: this.data.price,
        genre: this.data.genre,
        published: parseDateOnly(this.data.published),
        description: this.data.description ?? '',
        pageCount: this.data.pageCount ?? null,
        coverImageUrl: this.data.coverImageUrl ?? '',
      });
    }
  }

  getErrorMessage(controlName: string): string {
    const control = this.bookForm.get(controlName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.hasError('required')) return `${this.formatFieldName(controlName)} is required.`;
    if (control.hasError('pattern')) {
      if (controlName === 'isbn') return 'Invalid ISBN format (10 or 13 digits).';
      if (controlName === 'coverImageUrl')
        return 'Must be a valid URL starting with http or https.';
    }
    if (control.hasError('min')) {
      if (controlName === 'price') return 'Price must be 0 or greater.';
      if (controlName === 'pageCount') return 'Page count must be at least 1.';
    }
    return 'Invalid value.';
  }

  onSubmit(): void {
    if (!this.bookForm.valid) return;

    const formValue = this.bookForm.getRawValue();
    const published = formValue.published ? formatDateOnly(formValue.published) : '';
    const bookData: BookFormValue = {
      title: formValue.title.trim(),
      isbn: formValue.isbn.replace(/[-\s]/g, '').toUpperCase(),
      authorName: formValue.authorName.trim(),
      price: formValue.price,
      genre: formValue.genre,
      published,
      ...(formValue.description.trim() ? { description: formValue.description.trim() } : {}),
      ...(formValue.pageCount != null ? { pageCount: formValue.pageCount } : {}),
      ...(formValue.coverImageUrl.trim() ? { coverImageUrl: formValue.coverImageUrl.trim() } : {}),
    };

    if (this.isEditMode) {
      this.dialogRef.close({ ...bookData, id: this.data!.id });
    } else {
      this.dialogRef.close(bookData);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  private formatFieldName(name: string): string {
    return name
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase())
      .trim();
  }
}
