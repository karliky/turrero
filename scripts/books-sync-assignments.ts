import { openDb } from '../lib/db';
import { syncBookAssignments } from '../lib/book-assignments';

const db = openDb(undefined, { readOnly: true });
try {
  syncBookAssignments(db);
  console.log('Book assignments synchronized');
} finally {
  db.close();
}
