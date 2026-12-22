import { z } from 'zod';

const ISBN_PATTERN = /^(?:(?:\d[-\s]?){9}[\dXx]|(?:\d[-\s]?){13})$/;
const URL_PATTERN = /^https?:\/\/.+\..+/;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeIsbn(value: string): string {
  return value.replace(/[-\s]/g, '').toUpperCase();
}

function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const requiredText = (max: number) => z.string().trim().min(1).max(max);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value));

const optionalUrl = z
  .union([
    z.literal(''),
    z.string().trim().regex(URL_PATTERN, 'Must be a valid URL starting with http or https.'),
  ])
  .nullable()
  .optional()
  .transform((value) => (value === '' ? null : value));

const isbnSchema = z
  .string()
  .trim()
  .regex(ISBN_PATTERN, 'Invalid ISBN format (10 or 13 digits).')
  .transform(normalizeIsbn);

const publishedSchema = z
  .string()
  .trim()
  .regex(DATE_ONLY_PATTERN, 'Published date must use the YYYY-MM-DD format.')
  .refine(isValidDateOnly, 'Published date is not a valid calendar date.');

const bookFields = {
  title: requiredText(200),
  authorName: requiredText(200),
  genre: requiredText(100),
  price: z.number().finite().min(0).max(100_000),
  published: publishedSchema,
  isbn: isbnSchema,
  description: optionalText(2_000),
  pageCount: z.number().int().min(1).max(100_000).nullable().optional(),
  coverImageUrl: optionalUrl,
};

export const createBookSchema = z.object(bookFields);

export const updateBookSchema = z
  .object({
    title: bookFields.title.optional(),
    authorName: bookFields.authorName.optional(),
    genre: bookFields.genre.optional(),
    price: bookFields.price.optional(),
    published: bookFields.published.optional(),
    isbn: bookFields.isbn.optional(),
    description: bookFields.description,
    pageCount: bookFields.pageCount,
    coverImageUrl: bookFields.coverImageUrl,
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'At least one field must be provided.',
  });

export const signinSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(EMAIL_PATTERN, 'Please enter a valid email address.'),
  password: z.string().min(1).max(128),
});

export const signupSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(EMAIL_PATTERN, 'Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must include uppercase, lowercase, and a number.',
    ),
  firstName: requiredText(100),
  lastName: requiredText(100),
  phone: optionalText(30),
  address: optionalText(200),
  city: optionalText(100),
  state: optionalText(100),
  zipCode: optionalText(20),
  country: optionalText(100),
});

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
export type SigninInput = z.infer<typeof signinSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
