import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { BookStore } from '../../../../core/services/book-store';
import { BookDialogResult } from '../../components/book-form/book-form';
import { List } from './list';

class MatDialogStub {
  readonly result = new Subject<BookDialogResult | undefined>();
  readonly open = vi.fn(() => ({ afterClosed: () => this.result.asObservable() }));
}

describe('List', () => {
  let component: List;
  let fixture: ComponentFixture<List>;
  let dialog: MatDialogStub;
  let store: BookStore;

  beforeEach(async () => {
    localStorage.clear();
    dialog = new MatDialogStub();

    await TestBed.configureTestingModule({
      imports: [List],
      providers: [{ provide: MatDialog, useValue: dialog }],
    }).compileComponents();

    fixture = TestBed.createComponent(List);
    component = fixture.componentInstance;
    store = TestBed.inject(BookStore);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should add a book when the create dialog closes with a new book', () => {
    const initialCount = store.books().length;

    component.openCreateDialog();
    expect(dialog.open).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ maxWidth: '95vw', maxHeight: '90vh' }),
    );

    dialog.result.next({
      title: 'New Book',
      authorName: 'Jane Doe',
      genre: 'Fiction',
      price: 12.5,
      published: '2020-01-15',
      isbn: '9780306406157',
    });

    expect(store.books().length).toBe(initialCount + 1);
  });

  it('should update a book when the edit dialog closes', () => {
    const book = store.books()[0];

    component.openEditDialog(book);
    expect(dialog.open).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ data: book, maxWidth: '95vw' }),
    );

    dialog.result.next({ ...book, title: 'Updated title' });

    expect(store.books().find((item) => item.id === book.id)?.title).toBe('Updated title');
  });

  it('should delete a book', () => {
    const book = store.books()[0];

    component.deleteBook(book);

    expect(store.books().find((item) => item.id === book.id)).toBeUndefined();
  });
});
