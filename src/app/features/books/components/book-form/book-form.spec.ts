import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Book } from '../../../../shared/models/book';
import { BookForm } from './book-form';

describe('BookForm', () => {
  let component: BookForm;
  let fixture: ComponentFixture<BookForm>;
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  const existingBook: Book = {
    id: 'clean-code',
    title: 'Clean Code',
    authorName: 'Robert C. Martin',
    genre: 'Software Engineering',
    price: 29.99,
    published: '2008-08-01',
    isbn: '978-0-13-235088-4',
  };

  async function setup(data: Book | null = null): Promise<void> {
    dialogRef = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [BookForm],
      providers: [
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: dialogRef },
        ...(data ? [{ provide: MAT_DIALOG_DATA, useValue: data }] : []),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BookForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('should create', async () => {
    await setup();
    expect(component).toBeTruthy();
    expect(component.isEditMode).toBe(false);
  });

  it('should normalize and close the form data when creating a book', async () => {
    await setup();

    component.bookForm.patchValue({
      title: '  New Book  ',
      isbn: '978-0-306-40615-7',
      authorName: '  Jane Doe  ',
      price: 12.5,
      genre: 'Fiction',
      published: new Date(2020, 0, 15),
    });

    component.onSubmit();

    expect(dialogRef.close).toHaveBeenCalledWith({
      title: 'New Book',
      isbn: '9780306406157',
      authorName: 'Jane Doe',
      price: 12.5,
      genre: 'Fiction',
      published: '2020-01-15',
      description: null,
      pageCount: null,
      coverImageUrl: null,
    });
  });

  it('should consider an existing seed book valid for edition', async () => {
    await setup(existingBook);

    expect(component.isEditMode).toBe(true);
    expect(component.bookForm.valid).toBe(true);
  });

  it('should keep the id and date when updating a book', async () => {
    await setup(existingBook);
    component.bookForm.patchValue({ title: 'Clean Code (2nd edition)' });

    component.onSubmit();

    expect(dialogRef.close).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'clean-code',
        title: 'Clean Code (2nd edition)',
        published: '2008-08-01',
      }),
    );
  });
});
