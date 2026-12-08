export const statuses = ['Reading', 'Read', 'Want to read'] as const;
export type Status = typeof statuses[number];

export type Book = {
  id: string;
  title: string;
  author: string;
  status: Status;
  progress: number;
  rating: number;
  notes: string;
  cover_url: string | null;
};

export const covers = [
  ['#293c34', '#d7c28b', '✦'],
  ['#b76243', '#ffeed1', '❋'],
  ['#29374e', '#d8c49c', '☾'],
  ['#e2cdb1', '#73523a', '✿'],
  ['#4d5143', '#edd3a1', '✦'],
  ['#795953', '#ffebc8', '❧'],
];

export function coverFor(book: Book) {
  const index = sampleBooks.findIndex(item => item.title === book.title);
  const fallback = [...book.title].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return covers[index < 0 ? fallback % covers.length : index % covers.length];
}

function sample(id: string, title: string, author: string, status: Status, progress: number, rating = 0): Book {
  return { id, title, author, status, progress, rating, notes: '', cover_url: null };
}

export const sampleBooks: Book[] = [
  sample('sample-1', 'The Night Circus', 'Erin Morgenstern', 'Reading', 68),
  sample('sample-2', 'The Seven Husbands of Evelyn Hugo', 'Taylor Jenkins Reid', 'Read', 100, 5),
  sample('sample-3', 'Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 'Read', 100, 4),
  sample('sample-4', 'The Secret History', 'Donna Tartt', 'Want to read', 0),
  sample('sample-5', 'Piranesi', 'Susanna Clarke', 'Read', 100, 5),
  sample('sample-6', 'The Book of Delights', 'Ross Gay', 'Want to read', 0),
];
