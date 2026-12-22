import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Book, BookInput } from '../../shared/models/book';
import { API_BASE_URL } from '../config/api.config';
import { getApiErrorMessage } from './api-error';

const BOOKS_URL = `${API_BASE_URL}/books`;

@Service()
export class BookStore {
  private readonly http = inject(HttpClient);
  private readonly state = signal<Book[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly books = this.state.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  async loadBooks(): Promise<void> {
    this.loadingState.set(true);
    this.errorState.set(null);

    try {
      const response = await firstValueFrom(
        this.http.get<{ books: Book[] }>(BOOKS_URL, { withCredentials: true }),
      );
      this.state.set(response.books);
    } catch (error) {
      this.errorState.set(getApiErrorMessage(error, 'Unable to load the book catalog.'));
    } finally {
      this.loadingState.set(false);
    }
  }

  async addBook(input: BookInput): Promise<Book> {
    this.errorState.set(null);

    try {
      const response = await firstValueFrom(
        this.http.post<{ book: Book }>(BOOKS_URL, input, { withCredentials: true }),
      );
      this.state.update((books) => [...books, response.book]);
      return response.book;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Unable to create the book.');
      this.errorState.set(message);
      throw new Error(message);
    }
  }

  async updateBook(book: Book): Promise<Book> {
    this.errorState.set(null);

    try {
      const { id, ...payload } = book;
      const response = await firstValueFrom(
        this.http.patch<{ book: Book }>(`${BOOKS_URL}/${encodeURIComponent(id)}`, payload, {
          withCredentials: true,
        }),
      );
      this.state.update((books) =>
        books.map((item) => (item.id === response.book.id ? response.book : item)),
      );
      return response.book;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Unable to update the book.');
      this.errorState.set(message);
      throw new Error(message);
    }
  }

  async deleteBook(id: string): Promise<void> {
    this.errorState.set(null);

    try {
      await firstValueFrom(
        this.http.delete<void>(`${BOOKS_URL}/${encodeURIComponent(id)}`, {
          withCredentials: true,
        }),
      );
      this.state.update((books) => books.filter((book) => book.id !== id));
    } catch (error) {
      const message = getApiErrorMessage(error, 'Unable to delete the book.');
      this.errorState.set(message);
      throw new Error(message);
    }
  }

  clearError(): void {
    this.errorState.set(null);
  }
}
