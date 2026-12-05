// Shelf.jsx
// Shows one shelf as a realistic wooden cabinet panel. Used for all three
// shelves in Classic View: "Want to Read", "Currently Reading", and "Finished".
// Classic View always shows cover cards — there is no spine sub-view.
//
// Each shelf is a drag-and-drop target. Books dragged from any shelf land
// here. The inline MoveMenu dropdown is a keyboard/pointer fallback.
import { useState } from 'react';
import BookCard from './BookCard.jsx';
import { Trash } from './icons.jsx';
import { SHELF_LABELS } from '../libraryManager.js';

export default function Shelf({
  title,
  subtitle,
  books,
  onMove,
  onRemove,
  fromShelf,
  otherShelves = [],
  onDropMove,
}) {
  const [dragOver, setDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDragEnter = (e) => {
    e.preventDefault();
    setDragOver(true);
  };
  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const bookId = e.dataTransfer.getData('text/plain');
    if (bookId) onDropMove(bookId, fromShelf);
  };

  return (
    <section
      className={`shelf cabinet${dragOver ? ' shelf-drag-over' : ''}`}
      aria-label={title}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="shelf-header cabinet-header">
        <h2 className="shelf-title">{title}</h2>
        <span className="shelf-count">{books.length}</span>
      </header>
      {subtitle && <p className="shelf-subtitle">{subtitle}</p>}

      <div className="cabinet-interior">
        {books.length === 0 ? (
          <p className="shelf-empty">No books here yet.</p>
        ) : (
          <div className="cabinet-cover-area">
            <div className="book-grid">
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  draggable
                  footer={
                    <MoveMenu
                      book={book}
                      fromShelf={fromShelf}
                      otherShelves={otherShelves}
                      onMove={onMove}
                      onRemove={onRemove}
                    />
                  }
                />
              ))}
            </div>
            <div className="cabinet-board" aria-hidden="true" />
          </div>
        )}
      </div>
    </section>
  );
}

// A small native <select> that lets the user move the book to either of the
// other shelves, or remove it. Native select = no extra dependencies and works
// on mobile. The first option is a non-actionable label.
function MoveMenu({ book, fromShelf, otherShelves, onMove, onRemove }) {
  const currentLabel = SHELF_LABELS[fromShelf] || 'Shelf';
  return (
    <div className="move-menu">
      <label className="move-label">
        Move:
        <select
          className="move-select"
          value={fromShelf}
          onChange={(e) => {
            const next = e.target.value;
            e.target.value = fromShelf;
            if (next === '__remove') {
              onRemove(book);
            } else if (next !== fromShelf) {
              onMove(book, next);
            }
          }}
          aria-label={`Move or remove ${book.title}`}
        >
          <option value={fromShelf} disabled>
            On: {currentLabel}
          </option>
          {otherShelves.map((shelf) => (
            <option key={shelf} value={shelf}>
              Move to {SHELF_LABELS[shelf]}
            </option>
          ))}
          <option value="__remove">Remove from library</option>
        </select>
      </label>
      <button
        type="button"
        className="btn btn-ghost btn-remove"
        onClick={() => onRemove(book)}
        aria-label={`Remove ${book.title}`}
      >
        <Trash /> Remove
      </button>
    </div>
  );
}
