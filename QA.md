# Delivery verification

Browser verification was skipped at the user's request. Nothing has been deployed or published.

## Automated checks

`node tests/app.test.cjs` exercises the actual application script in a dependency-free, simulated DOM. This verifies application behavior, not browser layout or third-party services.

- All five manual event states and automatic schedule boundaries.
- Waiting room until explicit broadcast confirmation; recording preparation until explicit recording confirmation and optional availability time.
- Manual live override after scheduled end.
- Countdown updates and zero clamping.
- Developer controls only when enabled in config; production default is disabled.
- Exact live tab order; click and arrow-key navigation; no participation controls in replay.
- Notes save, restore, event separation, clipboard call, downloadable text contents, cancel/confirm clear, and repeated clear-dialog cancellation.
- Blocked localStorage fallback and persistent light/dark preference.
- ICS UTC start/end, permanent URL, CRLF delimiters and UTF-8 line folding.
- YouTube embed URL, direct fallback, reused/separate replay IDs and chapter timestamps.
- Missing/unsafe URLs and invalid schedule fallback.

Additional checks: JavaScript syntax, whitespace errors, and existence of the shipped relative HTML asset references.

## Still to verify in a real browser

- Desktop rendering at 1366×768 and 1920×1080; mobile at 390×844 and 320×700; zoom at 200%.
- Video appearance, letterboxing, internal panel scrolling, no page overflow on target desktop sizes, and dark-mode contrast.
- Keyboard focus sequence, dialog focus behavior, screen-reader announcements and actual clipboard/download permissions.
- Browser console and network requests, including GitHub Pages under a repository path.
- Real YouTube playback, Slido/Vevox QR destination, Google Forms access, approved photos, PDFs and booking service after the host supplies them.

The template contains intentional disabled placeholders for the external services and missing media. These are not live integrations. Sample video IDs in the tests are test strings only and do not appear in the delivered event configuration.

## Attendee workspace on the hosted project URL

- Check all five previews at 320, 360, 820 and 1440 CSS pixels. Verify wrapping, keyboard focus and reduced motion.
- Play a configured recording. Resize the sidebar, toggle theater and open notes. Confirm playback continues and the iframe stays mounted.
- Bookmark with B, insert a timestamp, seek from a bookmark, reload and resume. Confirm clearing bookmarks preserves notes. Check blocked browser storage.
- Block the YouTube API script. Verify the direct link and chapter reload fallback.
- With automatic mode enabled, publish a matching status file and verify a visible waiting room changes after deployment. Reset to auto. Verify mismatched IDs are ignored.
