# PropCode — Real Estate Property Management & Intelligent Matching System

An internal, lightweight, fast web application designed for real estate teams marketing via Instagram Reels. Enter a unique property code (such as `S001` or `R001`) during a client call to immediately retrieve full property details, internal owner contacts, and the top 3 matching available alternatives.

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Key Features

1. **Automatic Property Code Management**: Unique `S001`, `S002` (Sale) and `R001`, `R002` (Rental) codes. Persistent counters ensure deleted property codes are never reused.
2. **Instant Code Search (`/` or `Ctrl+K`)**: Case-insensitive lookup with zero page reloads, autocomplete suggestions, recently searched code pills, and clear not-found states.
3. **Intelligent Matching Engine (`src/services/matching.js`)**: Pure JavaScript weighted scoring (zero paid AI APIs):
   - Category (Sale vs. Rental): Mandatory match
   - Location: 25% (exact locality + customizable nearby clusters)
   - Property Type: 20%
   - Configuration: 20%
   - Budget: 15% (prioritizes within 15–20%)
   - Area: 10%
   - Furnishing & Amenities: 10%
   - Strictly excludes self, opposite category, and Sold / Rented / Inactive properties.
4. **Client Requirement Search**: Ranked property matching when clients describe requirements without a Reel code.
5. **Complete Property Inventory**: Table & Card views, filtering, sorting, quick status updates, one-click code & phone copy, click-to-call (`tel:`), Google Maps link, Instagram Reel link, image gallery lightbox, and print-friendly property sheets (with toggle to include/exclude owner details).
6. **Modular LocalStorage + Backup/Restore (`src/services/storage.js`)**:
   - Export/Import validated JSON backups (with duplicate detection and Replace vs. Merge confirmation).
   - Download CSV inventory report.
   - Browser storage usage indicator.
   - Realistic media handling: compressed image preview uploads + external URL references for photos, videos, floor plans, and documents.

> **Important Note on Storage**: Property records live in the current browser's `localStorage` and do **not** automatically sync across devices or team members. Export JSON backups regularly. To upgrade to a shared backend or database later, replace only the implementation inside `src/services/storage.js`.
