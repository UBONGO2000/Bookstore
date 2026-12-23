import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookList } from './book-list';
import { Book } from '../../../../shared/models/book';

describe('BookList', () => {
  let component: BookList;
  let fixture: ComponentFixture<BookList>;

  const mockBooks: Book[] = [
    {
      id: 'clean-code',
      title: 'Clean Code',
      authorName: 'Robert C. Martin',
      genre: 'Software Engineering',
      price: 29.99,
      published: '2008-08-01',
      isbn: '9780132350884',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookList],
    }).compileComponents();

    fixture = TestBed.createComponent(BookList);
    component = fixture.componentInstance;
  });

  it('should create', async () => {
    await fixture.whenStable();
    expect(component).toBeTruthy();
  });

  it('should accept books input', async () => {
    fixture.componentRef.setInput('books', mockBooks);
    await fixture.whenStable();
    expect(component.books()).toEqual(mockBooks);
  });

  it('should emit the book to edit', () => {
    let emitted: Book | undefined;
    component.edit.subscribe((book) => (emitted = book));

    component.editBook(mockBooks[0]);

    expect(emitted).toEqual(mockBooks[0]);
  });

  it('should emit the book to remove', () => {
    let emitted: Book | undefined;
    component.remove.subscribe((book) => (emitted = book));

    component.deleteBook(mockBooks[0]);

    expect(emitted).toEqual(mockBooks[0]);
  });

  it('should hide row actions when the user cannot manage books', async () => {
    fixture.componentRef.setInput('books', mockBooks);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.columns()).toEqual(['title', 'authorName', 'genre', 'price', 'published']);
    expect(fixture.nativeElement.querySelectorAll('.book-table button')).toHaveLength(0);
    expect(fixture.nativeElement.querySelectorAll('.book-card-actions button')).toHaveLength(0);
  });

  it('should give accessible names to row action buttons when management is allowed', async () => {
    fixture.componentRef.setInput('books', mockBooks);
    fixture.componentRef.setInput('canManage', true);
    fixture.detectChanges();
    await fixture.whenStable();

    const tableButtons = Array.from(
      fixture.nativeElement.querySelectorAll('.book-table button') as NodeListOf<HTMLButtonElement>,
    );
    expect(tableButtons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Edit Clean Code',
      'Delete Clean Code',
    ]);

    const cardButtons = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.book-card-actions button',
      ) as NodeListOf<HTMLButtonElement>,
    );
    expect(cardButtons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Edit Clean Code',
      'Delete Clean Code',
    ]);
  });
});
