# Book Tracker web app: update history

Each update gets a version number. Add it here AND to `APPVER` in `app/books/src.html` (and the note in `whatsNew()`),
so existing users see a one-time "What's new" note and My details shows the version.

## 1.1 (Dec 29, 2026)
- Safe sync between devices (app/shared/ksafe.js, added by build_books.py; same engine as ADHD 1.5 and Life Atlas 1.13). Before, every save replaced the whole library in the account, so a device holding an older copy (a laptop tab left open, a phone Home Screen app reopened from the background) could overwrite newer work from another device. Now a device only saves on top of the account copy it last saw (`updated_at`); if another device saved in between, it fetches that copy and merges book by book: changes from both sides are kept, a deletion never wipes an edit made on the other device. Sort and filter (`view`) stay per device.
- Checks for other devices' changes when the tracker comes back to the screen, on focus and every 30 seconds while open (waits while a book or pop-up is open).
- Version shown in My details; one-time What's new note for existing users.

## 1.0 (Nov 9, 2026)
- Launch.
