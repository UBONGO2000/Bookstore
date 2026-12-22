import { Component, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { BookStore } from '../../../../core/services/book-store';
import { Book } from '../../../../shared/models/book';
import { BookDialogResult, BookForm } from '../../components/book-form/book-form';
import { BookList } from '../../components/book-list/book-list';

@Component({
  imports: [BookList, MatButtonModule, MatIconModule],
  selector: 'app-list',
  styleUrl: './list.scss',
  templateUrl: './list.html',
})
export class List {
  private readonly dialog = inject(MatDialog);
  private readonly platformId = inject(PLATFORM_ID);
  readonly bookStore = inject(BookStore);

  readonly books = this.bookStore.books;
  readonly loading = this.bookStore.loading;
  readonly error = this.bookStore.error;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      void this.bookStore.loadBooks();
    }
  }

  reload(): void {
    void this.bookStore.loadBooks();
  }

  openCreateDialog(): void {
    const dialogRef = this.dialog.open<BookForm, null, BookDialogResult>(BookForm, {
      width: '600px',
      maxWidth: '95vw',
      maxHeight: '90vh',
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result && !result.id) {
        void this.bookStore.addBook(result).catch(() => undefined);
      }
    });
  }

  openEditDialog(book: Book): void {
    const dialogRef = this.dialog.open<BookForm, Book, BookDialogResult>(BookForm, {
      width: '600px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      data: book,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.id) {
        void this.bookStore.updateBook({ ...result, id: result.id }).catch(() => undefined);
      }
    });
  }

  deleteBook(book: Book): void {
    void this.bookStore.deleteBook(book.id).catch(() => undefined);
  }
}
