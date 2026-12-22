import { TestBed } from '@angular/core/testing';
import { BOOKS_STORAGE_KEY, BookStore, SEED_BOOKS } from './book-store';

describe('BookStore', () => {
  let store: BookStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(BookStore);
  });

  it('should start with the seed books', () => {
    expect(store.books().length).toBe(SEED_BOOKS.length);
    expect(store.books().map((book) => book.id)).toEqual(SEED_BOOKS.map((book) => book.id));
  });

  it('should add a book with an id and persist it', () => {
    const created = store.addBook({
      title: 'New Book',
      authorName: 'Jane Doe',
      genre: 'Fiction',
      price: 12.5,
      published: '2020-01-15',
      isbn: '9780306406157',
    });

    expect(created.id).toBeTruthy();
    expect(store.books()).toContainEqual(created);
    expect(JSON.parse(localStorage.getItem(BOOKS_STORAGE_KEY) ?? '[]')).toContainEqual(created);
  });

  it('should update an existing book', () => {
    const seed = store.books()[0];

    store.updateBook({ ...seed, title: 'Updated title' });

    expect(store.books().find((book) => book.id === seed.id)?.title).toBe('Updated title');
  });

  it('should delete a book', () => {
    const seed = store.books()[0];

    store.deleteBook(seed.id);

    expect(store.books().find((book) => book.id === seed.id)).toBeUndefined();
    expect(store.books().length).toBe(SEED_BOOKS.length - 1);
  });
});
