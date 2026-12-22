import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Book } from '../../shared/models/book';
import { BookStore } from './book-store';

const seedBook: Book = {
  id: 'clean-code',
  title: 'Clean Code',
  authorName: 'Robert C. Martin',
  genre: 'Software Engineering',
  price: 29.99,
  published: '2008-08-01',
  isbn: '9780132350884',
};

const newBookInput = {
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

describe('BookStore', () => {
  let store: BookStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(BookStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should load books from the API', async () => {
    const promise = store.loadBooks();
    const request = http.expectOne('/api/books');

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    expect(store.loading()).toBe(true);

    request.flush({ books: [seedBook] });
    await promise;

    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
    expect(store.books()).toEqual([seedBook]);
  });

  it('should expose an error when loading fails', async () => {
    const promise = store.loadBooks();
    const request = http.expectOne('/api/books');

    request.flush(
      { error: { code: 'SERVER_ERROR', message: 'Catalog unavailable.' } },
      { status: 500, statusText: 'Server Error' },
    );
    await promise;

    expect(store.loading()).toBe(false);
    expect(store.error()).toBe('Catalog unavailable.');
    expect(store.books()).toEqual([]);
  });

  it('should create a book through the API and add it to the state', async () => {
    const created: Book = { ...newBookInput, id: 'new-book' };
    const promise = store.addBook(newBookInput);
    const request = http.expectOne('/api/books');

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual(newBookInput);

    request.flush({ book: created });
    const result = await promise;

    expect(result).toEqual(created);
    expect(store.books()).toEqual([created]);
  });

  it('should update a book through the API', async () => {
    const promise = store.updateBook({ ...seedBook, title: 'Updated title' });
    const request = http.expectOne('/api/books/clean-code');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      title: 'Updated title',
      authorName: seedBook.authorName,
      genre: seedBook.genre,
      price: seedBook.price,
      published: seedBook.published,
      isbn: seedBook.isbn,
    });

    const updated = { ...seedBook, title: 'Updated title' };
    request.flush({ book: updated });
    await expect(promise).resolves.toEqual(updated);
  });

  it('should delete a book through the API', async () => {
    const promise = store.deleteBook('clean-code');
    const request = http.expectOne('/api/books/clean-code');

    expect(request.request.method).toBe('DELETE');
    expect(request.request.withCredentials).toBe(true);

    request.flush(null, { status: 204, statusText: 'No Content' });
    await promise;

    expect(store.books()).toEqual([]);
  });
});
