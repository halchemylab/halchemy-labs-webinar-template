# Halchemy Events

A reusable, buildless webinar website. One permanent URL serves registration, the waiting room, the live session, the event wrap-up, and the on-demand recording. Vanilla HTML, CSS, and JavaScript only. No backend, accounts, analytics, public chat, or build dependencies.

## Run locally

Open `index.html` directly for a quick look. For reliable localStorage, clipboard and video behavior, serve this folder over localhost:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Visit `http://127.0.0.1:8080/`. Python is optional development tooling; it is not part of the site. Any static server works. Clipboard access requires HTTPS or localhost; a manual copy fallback selects the notes if access is denied.

## Files

- `index.html`: accessible page structure.
- `style.css`: responsive light/dark interface, system fonts, reduced-motion support.
- `config.js`: all event content, branding, settings and integrations.
- `app.js`: lifecycle, player, tabs, calendar, private notes and theme.
- `experience.css` and `workspace.js` provide responsive viewing controls and replay tools.
- `status.json` supplies optional host updates.
- `assets/`: approved logos, speaker photos, QR images, PDFs and documents.
- `tests/`: dependency-free logic/DOM checks; development only.

## Configure an event

Edit the documented sections of `config.js`. Keep the same object shape. Use ordinary text, not HTML, for copy. Set a unique `event.id` before attendees start taking notes. A changed ID intentionally creates a separate notes storage area.

Set `startsAt` and `endsAt` as ISO timestamps **with an explicit offset**, and `timeZone` as an IANA timezone. The sample is January 10, 2027, 10:00–10:30 AM in `America/Los_Angeles` (UTC−08:00). Date/time and calendar exports use these settings; countdown is calculated from the absolute start instant. Set `event.tentative` to false once confirmed. Invalid schedules show a date placeholder and disable calendar creation.

Company name, product, website, logo, support contact, light/dark accent colors, speaker content, agenda, takeaways, chapters, and calls to action are configurable. Use accessible accent colors with enough contrast against their backgrounds. Logo and speaker photo are optional: a clearly identified monogram/initials placeholder appears until supplied. Replace `assets/favicon.svg` when adapting the template to another company. The browser title and page description update from the event configuration.

Use relative asset paths, such as `assets/henry-pai.jpg` or `assets/presentation.pdf`, without a leading `/`. File names are case sensitive on GitHub Pages. Blank external URLs intentionally render disabled controls, never fake integrations. Supply real links before opening registration. A configured URL is not a guarantee that a third-party service is operational; check each real integration yourself.

## Connect external services

### YouTube

1. Create a YouTube livestream with embedding enabled.
2. Copy the **11-character video ID**, not the entire watch URL, into `integrations.youtubeLiveId`.
3. Test embedding from the actual hosted site. YouTube restrictions and privacy extensions can prevent playback. The player always includes a direct YouTube fallback link; cross-origin restrictions prevent reliable automatic detection of all playback failures.
4. Do not enable any public chat embed. This template embeds video only, using `youtube-nocookie.com` and preserving the presentation's 16:9 ratio with letterboxing as needed.
5. A replay uses `youtubeReplayId` when supplied, otherwise the original live ID.

Replay loads the YouTube IFrame Player API from YouTube when a video is configured. No API key is required. The host verifies broadcast and recording readiness. If the API is blocked, the basic embed and direct link remain available.

### Attendee controls

Use S for the sidebar, N for notes, T for theater, F for fullscreen where supported, and Escape to restore the layout. Shortcuts work while the page has focus outside text fields and the embedded player. Use the slider above desktop tabs to adjust panel width. On phones the video sticks above the scrolling content in portrait mode.

During replay, B creates a clickable bookmark. Insert time adds a plain timestamp to notes. Resume uses the last saved playback position. Progress and bookmarks are local to this browser, event and video. Clearing notes leaves bookmarks intact. The notes download contains text only.

### Host updates on GitHub Pages

Leave `status.override` at `auto` and set `status.json`’s `eventId` to the same value as `event.id`. While visible over HTTP(S), the page checks this file on load and roughly every 30 seconds when `features.syncStatus` is enabled. File previews skip polling. A manual override in config.js takes precedence.

Publish `{"eventId":"halchemy-webinar-demo-2027","override":"live"}` with the actual event ID after verifying playback. Publish `ended` when finished. A live override continues past the scheduled end. Restore `auto` to return to the configured schedule. Deployments and caching can delay transitions. A failed check retains the previous setting. Only the state is synchronized. Publish video IDs before attendees arrive, since changes to config.js require a refresh.

### Slido, Vevox or another engagement service

Set `integrations.engagement.name`, `url`, `code`, and `qrImage`. Download the real QR image from your provider into `assets/`, then reference its relative path. The QR placeholder is deliberately not scannable. These fields are provider neutral: changing them requires no app logic changes. Participants answer polls and submit questions in a new tab; the template neither processes nor stores those submissions. Never point a QR code at an unverified destination.

### Google Forms

Paste the public attendee-facing Forms URLs into `registrationUrl` and `surveyUrl`. Check their sharing settings while signed out. Forms open in a new tab. The website does not collect attendee identities or verify registration. Set `bookingUrl` to your consultation scheduler, and `speaker.professionalUrl` to LinkedIn or a professional website.

### Resources

Set `resources.presentation.url` to your approved PDF, then add optional objects to `documents` and `links`. Each uses `title`, `detail`, and `url`. Local assets and HTTP(S) links work. Downloads open in a new tab so the event stays open. No slide deck or other content is fabricated in this template.

## Lifecycle and preview

`status.override` supports `auto`, `upcoming`, `starting-soon`, `live`, `ended`, and `on-demand`. A manual state wins over scheduling. Manual live/on-demand with no valid video ID shows an explicit video connection placeholder.

With `auto`:

| Condition | Attendee state |
| --- | --- |
| Before scheduled start | Upcoming, live countdown and calendar |
| Start reached, before end, `broadcastConfirmed: false` | Starting soon |
| Start reached, before end, `broadcastConfirmed: true` | Live |
| End reached, recording not confirmed | Event ended / recording being prepared |
| End reached, `recordingReady: true`, optional `replayAvailableAt` reached | On-demand |

`replayAvailableAt` alone never marks a recording ready. If the session runs overtime, manually override to `live`; return to `auto` or `ended` when it ends. A live override remains live until you change it.

For developer preview, temporarily set `features.demoMode: true`. A labeled state selector appears. Switch among all five states without changing scheduling. Select “Configured schedule” to return to the configured behavior. Preview does not persist or change the configuration. Query strings and browser storage cannot turn on developer controls. **Set `demoMode: false` before production**; it is false in the delivered configuration.

Live has exactly three tabs: Participate, Speaker, Resources. Replay replaces Participate with Takeaways and removes live participation controls. Chapters are optional and seek in place when the API is ready and otherwise reload the recording at the chosen timestamp; playback may require another click under browser autoplay rules. Overview includes the complete event description and agenda. All sidebar panels can scroll independently on desktop. Mobile and short screens use normal page scrolling.

## Schedule-only operation with status.json set to auto

1. Before the event: configure all assets, URLs and schedule; test calendar exports, QR destination, notes, and video on the hosted URL.
2. At the scheduled start: `auto` shows the waiting screen until you verify the stream, set `broadcastConfirmed: true`, commit/push configuration changes and refresh the page.
3. At the scheduled end: `auto` shows the thank-you screen and recording preparation message. Keep the presentation and survey available.
4. Verify the processed recording is publicly playable and embeddable. Use the same ID or set `youtubeReplayId`. Adjust chapters to match the actual replay.
5. Set `recordingReady: true`, optionally set `replayAvailableAt`, and use `auto` (or explicitly override to `on-demand`). Publish configuration changes and refresh. The permanent URL now hosts replay, takeaways, resources, notes, survey and consultation.

## Private notes

Notes save immediately on input under `halchemy:notes:<event.id>` in localStorage. Revisiting the same origin/browser/event restores them. Copy, text download, and confirmation-protected clear are provided. Notes are never put in calendar links, forms, video parameters, requests, logs or external services. Storage is local to the browser profile, not encrypted, not synced and accessible to other people using that browser. Private browsing, device changes or clearing browser data may remove access. Download important notes. If storage is blocked or full, the page explicitly tells attendees to download their notes and warns on leaving with unsaved content.

## Deploy with GitHub Pages (when approved)

Nothing is deployed by this project creation. When ready:

1. Commit these files to the repository and push to GitHub.
2. In repository **Settings → Pages**, select **Deploy from a branch**, choose the intended branch and **/(root)**, and save.
3. Wait for the Pages deployment to finish. Open `https://<account>.github.io/<repository>/`.
4. Test at that repository URL, especially local assets, video embedding and clipboard access. All local references are relative and require no build or special server rewrites.

No custom domain, backend, Actions build, npm or Node runtime is required. Cache/CDN updates can take time. Reload after configuration changes. The demo is public static content: do not commit passwords, keys, private attendee lists or credentials.

## Duplicate for the next webinar

Copy the repository (or use GitHub's template repository feature), change `event.id`, update the config sections, and replace assets. Leave missing URLs blank until real services are ready. Reset broadcast/recording flags, set the new schedule and `override: 'auto'`, and disable demo mode. Test the permanent URL for the new repository. Separate repositories have separate URL paths; notes are separated by the configured event ID.

## Verification

Run `node tests/app.test.cjs` for the optional development checks (Node is used only for tests; the website needs none). They cover schedule boundaries, manual overrides, replay readiness, countdown, all five rendered states, tabs and arrow-key behavior, notes persistence/isolation/copy/download/clear, calendar contents and missing URLs. Browser layout checks should cover 1366×768, 1920×1080, 390×844, 320×700 and 200% zoom. Check light/dark mode, Tab/Shift+Tab, arrow-key tabs, visible focus, the clear confirmation dialog, and real external integrations before each event. Desktop panels scroll internally; small screens scroll normally. See `QA.md` for the actual checks and verification limits of this delivery.
