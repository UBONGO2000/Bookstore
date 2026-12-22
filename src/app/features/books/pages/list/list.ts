import { Component, inject } from '@angular/core';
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
  private readonly bookStore = inject(BookStore);

  readonly books = this.bookStore.books;

  openCreateDialog(): void {
    const dialogRef = this.dialog.open<BookForm, null, BookDialogResult>(BookForm, {
      width: '600px',
      maxWidth: '95vw',
      maxHeight: '90vh',
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result && !result.id) {
        this.bookStore.addBook(result);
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
        this.bookStore.updateBook({ ...result, id: result.id });
      }
    });
  }

  deleteBook(book: Book): void {
    this.bookStore.deleteBook(book.id);
  }
}
