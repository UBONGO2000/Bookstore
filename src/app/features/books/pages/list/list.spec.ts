import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { BookStore } from '../../../../core/services/book-store';
import { Book } from '../../../../shared/models/book';
import { BookDialogResult } from '../../components/book-form/book-form';
import { List } from './list';

class MatDialogStub {
  readonly result = new Subject<BookDialogResult | undefined>();
  readonly open = vi.fn(() => ({ afterClosed: () => this.result.asObservable() }));
}

const seedBooks: Book[] = [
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

describe('List', () => {
  let component: List;
  let fixture: ComponentFixture<List>;
  let dialog: MatDialogStub;
  let store: BookStore;
  let http: HttpTestingController;

  beforeEach(async () => {
    dialog = new MatDialogStub();

    await TestBed.configureTestingModule({
      imports: [List],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialog, useValue: dialog },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(List);
    component = fixture.componentInstance;
    store = TestBed.inject(BookStore);
    http = TestBed.inject(HttpTestingController);

    const loadRequest = http.expectOne('/api/books');
    loadRequest.flush({ books: seedBooks });
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create and load the catalog from the API', () => {
    expect(component).toBeTruthy();
    expect(store.books()).toEqual(seedBooks);
  });

  it('should add a book when the create dialog closes with a new book', async () => {
    component.openCreateDialog();
    expect(dialog.open).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ maxWidth: '95vw', maxHeight: '90vh' }),
    );

    const input = {
      title: 'New Book',
      authorName: 'Jane Doe',
      genre: 'Fiction',
      price: 12.5,
      published: '2020-01-15',
      isbn: '9780306406157',
      description: null,
      pageCount: null,
      coverImageUrl: null,
    };
    dialog.result.next(input);

    const request = http.expectOne('/api/books');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(input);

    const created: Book = { ...input, id: 'new-book' };
    request.flush({ book: created }, { status: 201, statusText: 'Created' });
    await fixture.whenStable();

    expect(store.books().length).toBe(seedBooks.length + 1);
    expect(store.books()).toContainEqual(created);
  });

  it('should update a book when the edit dialog closes', async () => {
    const book = store.books()[0]!;

    component.openEditDialog(book);
    expect(dialog.open).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ data: book, maxWidth: '95vw' }),
    );

    const updated = { ...book, title: 'Updated title' };
    dialog.result.next(updated);

    const request = http.expectOne(`/api/books/${book.id}`);
    expect(request.request.method).toBe('PATCH');
    request.flush({ book: updated });
    await fixture.whenStable();

    expect(store.books().find((item) => item.id === book.id)?.title).toBe('Updated title');
  });

  it('should delete a book', async () => {
    const book = store.books()[0]!;

    component.deleteBook(book);

    const request = http.expectOne(`/api/books/${book.id}`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(store.books().find((item) => item.id === book.id)).toBeUndefined();
  });
});
