export interface Book {
  id: string;
  title: string;
  authorName: string;
  genre: string;
  price: number;
  published: string;
  isbn: string;
  description?: string | null;
  pageCount?: number | null;
  coverImageUrl?: string | null;
}

export type BookInput = Omit<Book, 'id'>;
