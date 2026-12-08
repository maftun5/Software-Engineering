// App.jsx
// The top-level component. It holds the only pieces of state the app needs:
//   - library: the user's saved books (persisted to localStorage)
//   - results: the current search results
//   - loading / error / source: search status
//   - appMode: 'classic' | 'library'  (which shelf layout to show; persisted)
//   - theme: 'serious' | 'whimsical'  (colour theme; persisted)
//   - milestoneBanner: null | number  (page total to celebrate, or null)
// Everything else is derived from these.
import { useEffect, useMemo, useRef, useState } from 'react';
import SearchBar from './components/SearchBar.jsx';
import BookCard from './components/BookCard.jsx';
import Shelf from './components/Shelf.jsx';
import LibraryShelves from './components/LibraryShelves.jsx';
import {
  searchBooks,
  setDemoMode,
  setSimulateFailure,
} from './bookSearch.js';
import {
  SHELVES,
  loadLibrary,
  saveLibrary,
  addBook,
  removeBook,
  moveBook,
  isInLibrary,
  finishedPageTotal,
  sampleLibrary,
} from './libraryManager.js';
import {
  milestoneLevel,
  shouldCelebrate,
  loadCelebratedLevel,
  saveCelebratedLevel,
} from './milestones.js';
import './App.css';

const APP_MODE_KEY = 'myshelf:appMode:v1';
const THEME_KEY = 'myshelf:theme:v1';

function loadAppMode() {
  try {
    const v = localStorage.getItem(APP_MODE_KEY);
    return v === 'classic' ? 'classic' : 'library';
  } catch {
    return 'library';
  }
}

function loadTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'whimsical' ? 'whimsical' : 'serious';
  } catch {
    return 'serious';
  }
}

export default function App() {
  const [library, setLibrary] = useState(() => loadLibrary());
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [source, setSource] = useState('');
  const [lastQuery, setLastQuery] = useState('');
  const [demoOn, setDemoOn] = useState(false);
  const [failOn, setFailOn] = useState(false);
  const [appMode, setAppMode] = useState(() => loadAppMode());
  const [theme, setTheme] = useState(() => loadTheme());
  const [milestoneBanner, setMilestoneBanner] = useState(null);
  // celebratedLevel is kept in a ref; it drives localStorage but does not need
  // to trigger re-renders itself.
  const celebratedLevelRef = useRef(loadCelebratedLevel());
  const bannerTimerRef = useRef(null);

  // Apply the data-theme attribute to the root element whenever theme changes.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
  }, [theme]);

  // Persist appMode.
  useEffect(() => {
    try { localStorage.setItem(APP_MODE_KEY, appMode); } catch { /* ignore */ }
  }, [appMode]);

  // Persist the library whenever it changes. This is the ONLY place we write
  // to localStorage, so we always save the validated, canonical list.
  useEffect(() => {
    saveLibrary(library);
  }, [library]);

  // Keep the demo / failure switches in bookSearch.js in sync with the toggles.
  useEffect(() => {
    setDemoMode(demoOn);
  }, [demoOn]);
  useEffect(() => {
    setSimulateFailure(failOn);
  }, [failOn]);

  const wantBooks = useMemo(
    () => library.filter((b) => b.shelf === SHELVES.WANT),
    [library]
  );
  const readingBooks = useMemo(
    () => library.filter((b) => b.shelf === SHELVES.READING),
    [library]
  );
  const finishedBooks = useMemo(
    () => library.filter((b) => b.shelf === SHELVES.FINISHED),
    [library]
  );
  const finishedTotal = useMemo(() => finishedPageTotal(library), [library]);

  const nextMilestone = useMemo(() => {
    const level = milestoneLevel(finishedTotal);
    const next = (level + 1) * 200;
    return next - finishedTotal;
  }, [finishedTotal]);

  // Show a celebration banner when the milestone level increases.
  // We keep the celebrated level in a ref to avoid stale-closure issues.
  function checkMilestone(newTotal) {
    const level = milestoneLevel(newTotal);
    if (shouldCelebrate(level, celebratedLevelRef.current)) {
      celebratedLevelRef.current = level;
      saveCelebratedLevel(level);
      setMilestoneBanner(level * 200);
      // Auto-dismiss after 6 seconds.
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => setMilestoneBanner(null), 6000);
    }
  }

  // Run a search. Catches every error from bookSearch.js and turns it into a
  // user-visible message. Never silently pretends success.
  async function handleSearch(query) {
    setLoading(true);
    setError(null);
    setResults([]);
    setSource('');
    setLastQuery(query);
    try {
      const { books, source: src } = await searchBooks(query);
      setResults(books);
      setSource(src);
    } catch (err) {
      const message =
        (err && err.message) ||
        'The search could not be completed. Please try again.';
      setError({ message, kind: err && err.kind });
    } finally {
      setLoading(false);
    }
  }

  function handleAdd(book) {
    setLibrary((prev) => addBook(prev, book, SHELVES.WANT));
  }
  function handleRemove(book) {
    // No celebration after removing a book; just update celebrated level
    // silently if needed so we don't fire on a subsequent re-add.
    setLibrary((prev) => {
      const next = removeBook(prev, book.id);
      return next;
    });
  }
  function handleMove(book, toShelf) {
    setLibrary((prev) => {
      const next = moveBook(prev, book.id, toShelf);
      if (toShelf === SHELVES.FINISHED) {
        checkMilestone(finishedPageTotal(next));
      }
      return next;
    });
  }
  function handleDropMove(bookId, toShelf) {
    setLibrary((prev) => {
      const next = moveBook(prev, bookId, toShelf);
      if (toShelf === SHELVES.FINISHED) {
        checkMilestone(finishedPageTotal(next));
      }
      return next;
    });
  }

  function handleLoadSample() {
    // Replace the library with the 500-page sample. Set celebrated level
    // silently to match, so the sample load never fires a banner.
    const sample = sampleLibrary();
    const total = finishedPageTotal(sample);
    const level = milestoneLevel(total);
    celebratedLevelRef.current = level;
    saveCelebratedLevel(level);
    setLibrary(sample);
  }

  function handleClearLibrary() {
    if (window.confirm('Remove all books from your library? This cannot be undone.')) {
      celebratedLevelRef.current = 0;
      saveCelebratedLevel(0);
      setMilestoneBanner(null);
      clearTimeout(bannerTimerRef.current);
      setLibrary([]);
    }
  }

  function dismissBanner() {
    clearTimeout(bannerTimerRef.current);
    setMilestoneBanner(null);
  }

  const shelfProps = {
    onMove: handleMove,
    onRemove: handleRemove,
    onDropMove: handleDropMove,
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">📚</span>
          <div>
            <h1 className="brand-name">MyShelf</h1>
            <p className="brand-tag">A minimal visual bookshelf for recreational readers</p>
          </div>
        </div>

        <div className="header-controls">
          <div className="app-mode-toggle" role="group" aria-label="Display mode">
            <button
              type="button"
              className={appMode === 'classic' ? 'active' : ''}
              onClick={() => setAppMode('classic')}
            >
              Classic View
            </button>
            <button
              type="button"
              className={appMode === 'library' ? 'active' : ''}
              onClick={() => setAppMode('library')}
            >
              Library Shelves View
            </button>
          </div>

          <div className="theme-toggle" role="group" aria-label="Colour theme">
            <button
              type="button"
              className={theme === 'serious' ? 'active' : ''}
              onClick={() => setTheme('serious')}
              title="Serious: warm paper and wooden shelf"
            >
              Serious
            </button>
            <button
              type="button"
              className={theme === 'whimsical' ? 'active' : ''}
              onClick={() => setTheme('whimsical')}
              title="Whimsical: pastel pastels and bright accents"
            >
              Whimsical
            </button>
          </div>

          <label className="toggle" title="Use fixed sample data instead of calling any API">
            <input
              type="checkbox"
              checked={demoOn}
              onChange={(e) => setDemoOn(e.target.checked)}
            />
            Demo mode
          </label>
          <label className="toggle" title="Force every search to fail, to test the error UI">
            <input
              type="checkbox"
              checked={failOn}
              onChange={(e) => setFailOn(e.target.checked)}
            />
            Simulate API failure
          </label>
        </div>
      </header>

      <main className="app-main">
        <section className="search-section" aria-label="Search for books">
          <SearchBar onSearch={handleSearch} loading={loading} />

          <div className="search-meta">
            {loading && <p className="status loading">Searching…</p>}
            {!loading && source && results.length > 0 && (
              <p className="status source">Results from {source}.</p>
            )}
            {!loading && error && (
              <div className="status error" role="alert">
                <div className="error-content">
                  <strong>The search could not be completed.</strong>
                  <span>{error.message}</span>
                </div>
                {lastQuery && (
                  <button
                    type="button"
                    className="btn-retry"
                    onClick={() => handleSearch(lastQuery)}
                  >
                    Try Again
                  </button>
                )}
              </div>
            )}
            {!loading && !error && results.length === 0 && lastQuery && (
              <p className="status empty">No books found for &ldquo;{lastQuery}&rdquo;.</p>
            )}
          </div>

          {results.length > 0 && (
            <div className="book-grid" aria-label="Search results">
              {results.map((book) => {
                const added = isInLibrary(library, book.id);
                return (
                  <BookCard
                    key={book.id}
                    book={book}
                    actionLabel={added ? 'On your shelf' : 'Add to Library'}
                    disableAction={added}
                    actionKind={added ? 'ghost' : 'primary'}
                    onAction={handleAdd}
                  />
                );
              })}
            </div>
          )}
        </section>

        <section className="metric-bar" aria-label="Reading metric">
          <div className="metric">
            <span className="metric-number">{finishedTotal.toLocaleString()}</span>
            <span className="metric-label">
              pages represented by finished books
              <br />
              <small>(not pages actually read)</small>
              <br />
              <small className="metric-next">{nextMilestone.toLocaleString()} {nextMilestone === 1 ? 'page' : 'pages'} to your next milestone</small>
            </span>
          </div>
          <div className="metric-actions">
            <button type="button" className="btn btn-ghost" onClick={handleLoadSample}>
              Load 500-page sample
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleClearLibrary}>
              Clear library
            </button>
          </div>
        </section>

        {milestoneBanner !== null && (
          <div className="milestone-banner" role="status" aria-live="polite">
            <span className="milestone-text">
              🎉 {milestoneBanner.toLocaleString()} pages finished!
            </span>
            <button
              type="button"
              className="milestone-dismiss"
              onClick={dismissBanner}
              aria-label="Dismiss milestone banner"
            >
              ✕
            </button>
          </div>
        )}

        {appMode === 'classic' ? (
          <section className="shelves" aria-label="Your shelves">
            <Shelf
              title="Want to Read"
              books={wantBooks}
              fromShelf={SHELVES.WANT}
              otherShelves={[SHELVES.READING, SHELVES.FINISHED]}
              {...shelfProps}
            />
            <Shelf
              title="Currently Reading"
              books={readingBooks}
              fromShelf={SHELVES.READING}
              otherShelves={[SHELVES.WANT, SHELVES.FINISHED]}
              {...shelfProps}
            />
            <Shelf
              title="Finished"
              subtitle={`Total: ${finishedTotal.toLocaleString()} pages (known page counts only)`}
              books={finishedBooks}
              fromShelf={SHELVES.FINISHED}
              otherShelves={[SHELVES.WANT, SHELVES.READING]}
              {...shelfProps}
            />
          </section>
        ) : (
          <LibraryShelves
            wantBooks={wantBooks}
            readingBooks={readingBooks}
            finishedBooks={finishedBooks}
            finishedTotal={finishedTotal}
            {...shelfProps}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>MyShelf — a software engineering demo. Book data from Google Books &amp; Open Library.</p>
      </footer>
    </div>
  );
}
