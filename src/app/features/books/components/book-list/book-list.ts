import { Component, computed, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { Book } from '../../../../shared/models/book';

const BASE_COLUMNS = ['title', 'authorName', 'genre', 'price', 'published'];

@Component({
  imports: [CurrencyPipe, MatTableModule, MatIconModule, MatButtonModule],
  selector: 'app-book-list',
  styleUrl: './book-list.scss',
  templateUrl: './book-list.html',
})
export class BookList {
  books = input<Book[]>([]);
  canManage = input(false);
  edit = output<Book>();
  remove = output<Book>();

  readonly columns = computed(() =>
    this.canManage() ? [...BASE_COLUMNS, 'actions'] : BASE_COLUMNS,
  );

  editBook(book: Book): void {
    this.edit.emit(book);
  }

  deleteBook(book: Book): void {
    this.remove.emit(book);
  }
}
