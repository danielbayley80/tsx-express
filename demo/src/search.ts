export interface Book {
      id: number;
      title: string;
      author: string;
}

export interface SearchData {
      q: string;
      page: number;
      lastPage: number;
      total: number;
      results: Book[];
}

const PAGE_SIZE = 5;

/* A fake dataset, this would normally be a database query */
const books: Book[] = [
      ['The Hobbit', 'J. R. R. Tolkien'],
      ['The Two Towers', 'J. R. R. Tolkien'],
      ['The Return of the King', 'J. R. R. Tolkien'],
      ['The Great Gatsby', 'F. Scott Fitzgerald'],
      ['The Catcher in the Rye', 'J. D. Salinger'],
      ['The Grapes of Wrath', 'John Steinbeck'],
      ['East of Eden', 'John Steinbeck'],
      ['Of Mice and Men', 'John Steinbeck'],
      ['The Old Man and the Sea', 'Ernest Hemingway'],
      ['A Farewell to Arms', 'Ernest Hemingway'],
      ['The Time Machine', 'H. G. Wells'],
      ['The War of the Worlds', 'H. G. Wells'],
      ['The Invisible Man', 'H. G. Wells'],
      ['Nineteen Eighty-Four', 'George Orwell'],
      ['Animal Farm', 'George Orwell'],
      ['Brave New World', 'Aldous Huxley'],
      ['Pride and Prejudice', 'Jane Austen'],
      ['Sense and Sensibility', 'Jane Austen'],
      ['Emma', 'Jane Austen'],
      ['Great Expectations', 'Charles Dickens'],
      ['A Tale of Two Cities', 'Charles Dickens'],
      ['Oliver Twist', 'Charles Dickens'],
      ['Jane Eyre', 'Charlotte Brontë'],
      ['Wuthering Heights', 'Emily Brontë'],
      ['Frankenstein', 'Mary Shelley'],
      ['Dracula', 'Bram Stoker'],
].map(([title, author], index) => ({ id: index + 1, title, author }));

export function findResults(q: string, page: number): SearchData {
      const text = q.trim().toLowerCase();
      const matches = books.filter(({ title, author }) => `${title} ${author}`.toLowerCase().includes(text));
      const lastPage = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));

      // the page comes from the URL, so keep it to a page that exists
      const current = Math.min(Math.max(Math.trunc(page) || 1, 1), lastPage);
      const start = (current - 1) * PAGE_SIZE;

      return { q, page: current, lastPage, total: matches.length, results: matches.slice(start, start + PAGE_SIZE) };
}
