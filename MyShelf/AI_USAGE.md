# AI Usage & Verification Log

## 1. Tool Declaration & Code Generation
- **Bolt.new**: Used to generate the initial React client scaffolding, `bookSearch.js` catalog adapter, and `libraryManager.js` shelf state manager.
- **Gemini**: Used as a thought partner to structure technical documentation, format verification matrices, and write report templates compliant with ISE4133 specifications.

## 2. What Was Generated vs. What Was Verified & Changed
- **Generated**: Component layout (`App.jsx`, `SearchBar.jsx`, `BookCard.jsx`, `Shelf.jsx`), Google Books API `fetch` call, and basic array manipulation functions.
- **Verified Manually**: 
  1. Executed searches for "Little Women" and "Harry Potter" to verify schema mapping (title, author, cover, page count).
  2. Verified Google Books HTTP 429 quota error handling and fallback behavior to Open Library.
  3. Verified `localStorage` rehydration on browser reloads.
  4. Performed security verification against XSS and double-encoding issues.
- **Changed / Refactored**: 
  1. Refactored string handling to rely on React's native JSX escaping, eliminating double-encoded entities (such as `&#x27;` or `&amp;`) in rendered book titles.
  2. Added explicit fallback defaults (`0` for missing `pageCount` and placeholder image URLs for missing covers) to prevent `NaN` counter calculations.

## 3. Week 14 Update (milestones, themes, shelves view)
- **Kiro IDE (AI-assisted)**: Used to implement and edit the Week 14 features: the 200-page milestone banner (`src/milestones.js`, `App.jsx`), the Serious/Whimsical theme picker, the Library Shelves view with book spines (`components/LibraryShelves.jsx`, `components/BookSpine.jsx`) and drag-and-drop between shelves.
- **Claude (chat assistant)**: Used to draft the Week 14 report and this entry. We checked each statement against the code and the running app and edited the text ourselves.
- **Verified manually**: Maftuna ran the app with `npm run dev` and re-checked both fixes in Chrome. Nilufar tested every Week 14 feature on her own computer from the GitHub ZIP (commit c2fb69c) and recorded the results with screenshots in `Week14_Test_Record.docx`.
- **Changed after testing** (commit 6e03a3a):
  1. B1: the Demo mode entry for Little Women pointed to the cover of a different book. Its `coverImage` is now empty, so the app shows its "No cover" placeholder.
  2. F2: the metric bar said "1 pages to your next milestone"; it now says "1 page".
- **Scope decisions**: milestone every 200 pages instead of 100 and 1000, two themes (Serious, Whimsical) instead of three, vertical spines only.
- **Known and not fixed**: F1 (a library saved before milestones existed can trigger a late celebration) and F3 (a move that jumps two milestones shows only the higher banner).
