import { PLATFORM_ID, Service, afterNextRender, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Book } from '../../shared/models/book';

export const BOOKS_STORAGE_KEY = 'bookstore.books';

export const SEED_BOOKS: readonly Book[] = [
  {
    id: 'clean-code',
    title: 'Clean Code',
    authorName: 'Robert C. Martin',
    genre: 'Software Engineering',
    price: 29.99,
    published: '2008-08-01',
    isbn: '978-0-13235088-4',
  },
  {
    id: 'sapiens',
    title: 'Sapiens: A Brief History of Humankind',
    authorName: 'Yuval Noah Harari',
    genre: 'History',
    price: 18.99,
    published: '2011-01-01',
    isbn: '978-0-06231609-7',
  },
  {
    id: 'the-great-gatsby',
    title: 'The Great Gatsby',
    authorName: 'F. Scott Fitzgerald',
    genre: 'Classic Fiction',
    price: 12.49,
    published: '1925-04-10',
    isbn: '978-0-74327356-5',
  },
  {
    id: 'thinking-fast-and-slow',
    title: 'Thinking, Fast and Slow',
    authorName: 'Daniel Kahneman',
    genre: 'Psychology',
    price: 16.99,
    published: '2011-10-25',
    isbn: '978-0-37453355-7',
  },
];

@Service()
export class BookStore {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly state = signal<Book[]>(SEED_BOOKS.map((book) => ({ ...book })));

  readonly books = this.state.asReadonly();

  constructor() {
    afterNextRender(() => this.restore());
  }

  addBook(book: Omit<Book, 'id'>): Book {
    const created: Book = { ...book, id: this.createId() };
    this.state.update((books) => [...books, created]);
    this.persist();
    return created;
  }

  updateBook(book: Book): void {
    this.state.update((books) => books.map((item) => (item.id === book.id ? book : item)));
    this.persist();
  }

  deleteBook(id: string): void {
    this.state.update((books) => books.filter((book) => book.id !== id));
    this.persist();
  }

  private createId(): string {
    return (
      globalThis.crypto?.randomUUID?.() ??
      `book-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    );
  }

  private restore(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    try {
      const stored = localStorage.getItem(BOOKS_STORAGE_KEY);
      if (!stored) return;

      const parsed: unknown = JSON.parse(stored);
      if (this.isBookArray(parsed)) {
        this.state.set(parsed);
      }
    } catch {
      // Ignore corrupted or inaccessible storage and keep the seed data.
    }
  }

  private persist(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    try {
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(this.state()));
    } catch {
      // Ignore quota or storage access errors.
    }
  }

  private isBookArray(value: unknown): value is Book[] {
    return (
      Array.isArray(value) &&
      value.every((item) => {
        if (typeof item !== 'object' || item === null) return false;
        const book = item as Record<string, unknown>;
        return (
          typeof book['id'] === 'string' &&
          typeof book['title'] === 'string' &&
          typeof book['authorName'] === 'string' &&
          typeof book['genre'] === 'string' &&
          typeof book['price'] === 'number' &&
          typeof book['published'] === 'string' &&
          typeof book['isbn'] === 'string'
        );
      })
    );
  }
}
