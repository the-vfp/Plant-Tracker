# Changelog

## 2026-12-29 — Year in Review
- **✨ Year in Review**, from the new button on the home header. Total waterings, thirstiest plant, the camel, biggest day, longest streak, night owl waterings, most talked about, most photographed, how many plants there were through the year (with headstones), and where they came from. Arrows move between years
- **Superlatives and Big moments** are written by hand: add, edit or delete them on the page. They live in a new `yearbook` table (v11) and are included in backups. Importing an older backup leaves them alone
- **Back returns to the same spot in the list.** All plants, the Care log and Tend keep their scroll position, along with the search, sort and filters that were on. The scroll position and those settings are saved on each screen's history entry (`useRemembered()` in `useScreenHistory.js`)
- **Saving a new plant opens its page.** Back from there goes to the list

## 2026-12-28 — Where It Came From
- **Where I got it** on each plant, in Add/Edit Plant only. Places you've already entered are suggested as you type, and it's included in backups

## 2026-12-22 — Log and Care
- **A plant's page now has two tabs.** Log holds the schedule, watering, photos, calendar and notes. Care holds location, pot size and soil, plus the care guide
- **Care guides** cover light, water and soil, with links to where the advice came from. Plants of the same type share one, so an edit shows up on all of them. Each plant can also have a note of its own
- Guides are included in backups (adds a `careGuides` table via a v10 migration). Importing an older backup leaves existing guides alone

## 2026-12-22 — Where It Lives
- **Location, pot size and soil** on each plant. Add them in Add/Edit Plant; the plant page shows whichever ones are filled in. Locations and soil mixes you've already used are suggested as you type. All three are included in backups and Copy for Claude

## 2026-12-22 — Month Ahead
- **The week ahead opens into a month.** Tap **Month** to see how many plants need water each day, up to a year out. Tap a day for the list. Fertilizing, rotating and pest control show their own icon on the days they're due
- Later days assume every task gets done the day it comes due, so the calendar shifts as you log care

## 2026-12-22 — Safe Keeping
- **Storage protection.** The app now asks the browser to keep its data for good instead of treating it as clearable. Settings shows whether the browser agreed
- **Backup reminder** at the top of Tend once your last full backup is 14 days old. **Back up** saves everything, photos included; ✕ hides it for 3 days. Settings shows the date of the last backup
- **Safer import.** A restore now happens all at once, so a bad file or a failure partway leaves your current data alone

## 2026-12-12 — Find That Plant
- **Search box on All plants.** Type part of a name or a type ("lip", "pothos", "calathea") and the list narrows as you type; several words all have to match, in any order. It works alongside the All / Alive / Resting filter and the sort buttons, and the ✕ clears it. No match shows "No plants match …"

## 2026-11-03 — Calendar Tucked Away
- **The Watering Calendar now starts closed** on the plant page. Tap its header to open it

## 2026-10-31 — Check Back Later
- **Snooze a care task when the plant isn't ready.** Soil not dry yet? **Hold the ✓** on a Tend row instead of tapping it. A sheet slides up with **💧 Watered it** (in case you did after all) and a **− / +** stepper for how many days until you check back, with the day it lands on underneath ("3 days · Tuesday, Nov 3"). Any number of days, no presets; it opens on whatever you picked last time for that plant and task, so Serena opens on 1 and Draco on 3. A quick tap on ✓ still logs it like before
- **Snoozed plants act like any other scheduled day.** They leave Tend and show up in a quiet dashed **💤 Checking back** strip underneath ("Draco · Tue", with a **wake** button to bring one back now). They also sit on their check-back day in the week strip with a little 💤 (the drawer reads "Tue · 2 to water · 1 to check"), on the plant page ("💤 back Tue"), and in All plants ("11 days ago · 💤 back Tue")
- **Nothing is logged.** A snooze only moves the next day; the watering history, calendar and cadence stats don't change. Watering a snoozed plant early cancels the snooze, and when the day comes it returns with its true overdue count. Works for fertilize, rotate and pest control too. **Copy for Claude** says "soil checked, not ready — checking back Nov 3" so a snoozed plant isn't read as forgotten
- Snoozes live on the plant record (`snoozes`, `snoozeDays`), so there's no schema change and backups carry them. The math is `activeSnooze()` in `careSchedule.js`; the sheet is `SnoozeSheet.jsx` and closes with the back gesture like the photo lightbox

## 2026-10-28 — Back Means Back
- **The phone's back gesture now walks back through the app** instead of closing it. Every step forward (opening a plant, the growth timeline, Settings, Add/Edit Plant, a photo) goes into the browser history, so swiping back closes the photo, then returns to the plant, then home, and only leaves the app once you're on the Tend tab. The on-screen back arrows take the same path, so the arrow and the gesture always agree
- **Home remembers its tab.** Opening a plant from **All plants** or the **Care log** and coming back lands you on that tab again, not on Tend. Leaving Tend counts as one step, so back from any other tab returns to Tend; hopping between Care log and All plants doesn't pile up steps
- **Edit Plant returns to the plant** after saving (or backing out) instead of jumping home, and Settings returns to wherever you opened it from. Tapping the title in the app bar still goes straight home
- The screen state moved out of `useState` in `App.jsx`/`Home.jsx` into a small `useScreenHistory()` hook (`src/useScreenHistory.js`); the lightbox adds its own history step via `pushOverlay()`

## 2026-10-17 — Watering Calendar, Take Two
- **The Watering Calendar is now a stack of real month calendars** instead of a GitHub-style heatmap. Ellene's verdict on the heatmap was "confusing", and fair: weeks ran sideways and you had to count squares to know what day you were looking at. Now each month is a proper Monday-first grid with the day numbers in the circles, newest month on top. Green = watered that day, a ring = today, an orange ring = the day you tapped (the caption names it: "Mon, Oct 5 · 💧 watered · ✂️ pruned"), and the small dot in the corner = some other logged care, kept on purpose because it shows the care timeline at a glance. Days before the plant joined the collection stay blank. The **1 mo / 3 mo / 6 mo / 1 yr** buttons now mean how many months are stacked; six and twelve scroll inside the card
- **No more "watered twice" tier.** A day is watered or it isn't — two taps on the same day were always a slip, not a cadence, and the stats already treated them that way

## 2026-10-17 — Watering Calendar & Copy for Claude
- **Watering Calendar** on every plant page, under the cadence bars: a GitHub-style heatmap, one square per day, weeks as columns (Mon→Sun). Light = dry day, green = watered, deep green = watered twice or more, a small dot = some other logged care (fertilize, rotate, repot, prune, pest, move, propagate). Pick a **1 mo / 3 mo / 6 mo / 1 yr** window; the caption gives waterings in that window, the median gap, and the longest gap. Tap any square to read that day ("Mon, Oct 5 · 💧 watered · ✂️ pruned"). Days before the plant joined the collection (and the leading days outside the window) are faded so a new plant doesn't look neglected for months it wasn't here
- **📋 Copy for Claude** in Settings: builds a plain-text Markdown briefing of the whole collection and puts it on the clipboard (or **Download .md**). It's the backup data shaped for *reading* instead of for machines — plant names instead of `plantId` keys, a **Needs attention** list first (most overdue at the top), then each plant with its schedule, last-done dates, how often it was *really* watered over the last 90 days against what's configured ("actually ~8d apart → running a little behind schedule"), photo count, pinned notes and the five most recent notes. Photos contribute only a count and a date; nothing leaves the device until you paste it. The export logic lives in `contextExport.js` with the cadence math in `careStats.js`, shared with the calendar
- **Day counts now roll at midnight**, not at the time of the tap: "days since watered" and every due/overdue figure count local calendar days, so a plant watered at 11 pm reads "1 day ago" the next morning instead of flipping mid-afternoon. Along the way the app stopped calling `Date.now()` during render (a new `useNow()` hook ticks once a minute), the care feed no longer resets its paging from inside an effect, and `npm run lint` is clean for the first time in a while

## 2026-06-28 — Help & Settings Everywhere
- **Help and Settings on every screen**: the **?** and **⚙️** buttons used to live only on the home header — now they ride along in every app bar and the growth timeline too, so the Help Center and Settings are one tap away from anywhere instead of a trip back to home. On the green bars they render as white circles matching the back arrow; the home header keeps its cream bubbles, and the **⚙️** drops off the Settings screen itself (no point linking to where you already are)

## 2026-06-21 — Pest Control & Emoji Filters
- **Pest control care type**: 🐛 **Pest control** added across the app — a new care-note preset (shown as "Pest control" in the care log) and an optional **Pest control every** interval in Add/Edit Plant (leave blank for no reminder). It rides on the existing care-note vocabulary like fertilize/rotation: 🐛 notes drive the schedule, and each due pest check appears in the **Tend** tab with a one-tap ✓. Overdue reads in the softer tone (not an emergency like water). Adds a `pestInterval` field via a v9 database migration (existing plants default to no schedule). The Week Ahead strip stays watering-only
- **Filter the care log by emoji** (manga-style tri-state): a chip bar above both the master **Care log** and each plant's timeline, one chip per emoji present. A single chip cycles tap → **show only this** → **hide this** → clear, and you can stack several. Because each entry has just one emoji, the bar stays a single mode — it's either a "show only these" set or a "hide these" set, never a contradictory mix; tapping additional chips joins the current mode, and to switch modes you clear back down (or hit **All**, which resets everything). The bar hides itself when there's only one kind of entry to filter
- **Pin notes**: any note on a plant's page can be pinned to a dedicated "📌 Pinned" group at the top of the Care Log, lifted out of the chronological list — unpin and it drops back into its original spot by date. Adds a `pinned` field via a v7 database migration
- **Care schedules beyond watering**: the **Thirsty** tab is now **Tend** and covers fertilizing and rotation alongside watering, grouped per plant so the tasks you do together stay together
  - Set an optional **Fertilize every / Rotate every** interval in Add/Edit Plant (leave blank for no reminder); each due task gets a one-tap ✓ that logs it
  - Water overdue stays urgent (terracotta); fertilize/rotation read in a softer tone — overdue fert isn't an emergency
  - Fertilize/rotation ride on the existing 🧪/🔄 care notes, so there's no new logging flow. Adds `fertInterval`/`rotateInterval` via a v8 migration (existing plants default to no schedule)
  - Plants with a single due task show as a simple row; only plants with two or more get a grouped card. The home header now reads "X to tend · Y total"
- **Care schedule on the plant page**: each plant shows a small calendar of its tracked tasks — interval plus next-due (e.g. `💧 Water · every 4d · today`), so fertilize and rotation timing stays visible even though they're kept out of the Week Ahead strip
- **Growth photo timeline**: a focused full-screen view (📸 See growth) for plants with two or more photos — every photo oldest→newest down a timeline, each stamped with relative time since you got the plant ("Day 1", "+5 weeks", "+3 months"); tap any photo to enlarge
- **New propagation note**: 🌱 Propagation added to the care-note presets, shown as "Propagated" in the care log
- Fixed the **back arrow** rendering off-center on some phones — swapped the Unicode glyph for a centered inline SVG
- Trimmed the plant-icon presets in Add/Edit Plant from four rows to two

## 2026-06-21 — Cozy Plants Reskin
- Full **"Cozy Plants" kawaii reskin**: soft botanical palette, chunky outlined emoji "pots", plump rounded cards, and a sticker-pop lift on the hero elements — replaces the serif/mono "ledger" look with Fredoka + Nunito type
- **The Week Ahead** now reads as three clear tiers: empty days stay plain, days with plants to water get a soft desaturated green, and the selected day gets the full green with an outline ring (a selected day with nothing scheduled shows just the ring)
- The **Add plant** button is now leaf green to match the app's primary-action language; the blush pink is reserved for delight moments (watering confirmation, hearts, Revive)
- The **Care log** now looks identical on the home tab and on an individual plant's page — both use the same colored-bubble timeline, while the plant page keeps its per-entry edit/delete and photo thumbnails
- A plant's **icon can now be a custom emoji** in Add/Edit Plant, matching the care-note picker — type any emoji instead of choosing only from the presets
- Resting plants are no longer included in the home header count — the line now reads "X thirsty · Y total"

## 2026-05-30 — Graveyard & Help
- New **Graveyard**: plants can now be laid to rest instead of only permanently deleted. Lay-to-rest keeps the plant's full history (waterings, notes, photos) and is reversible — revive it anytime from its detail page
- Plant lifecycle status added via a v6 database migration; all existing plants default to alive, no data touched
- All plants tab gains an **All / Alive / Resting** filter (defaults to Alive, so the everyday view is unchanged); resting plants are dimmed with a 🪦 in place of the quick-water button
- Resting plants drop out of the Thirsty list, the Week Ahead strip, and the headline count — the count line now reads "X thirsty · Y total · Z resting"
- Plant detail shows a "Resting since …" banner, hides Water Now, and offers Revive for plants in the graveyard
- Demo seed lays the two holiday poinsettias (Minun, Clefa) to rest so the Graveyard isn't empty on first visit
- New **Help** button in the home header linking to the Plant Tracker Help Center (opens in a new tab)

## 2026-05-02 — Demo Seed
- Replaced the 17-plant placeholder seed (no events, no photos) with a curated lived-in dataset (19 plants, 47 waterings, 45 notes, 42 photos) so first-time visitors to the demo URL land on a populated app instead of an empty starter screen
- Seed dates re-anchor on first load — every event shifts so the most recent watering always lands one day before the visitor's "today," keeping the Week Ahead and Thirsty list populated regardless of when the demo is opened
- Seed data ships as a static asset (`public/demo-data.json`) so the JSON stays out of the JS bundle

## 2026-04-17 — Ledger Polish
- Plant cards in the All plants tab now show the species type in small-caps mono
- Dropped the redundant sage app-bar on the home screen; settings gear moved to the top-right of the Ledger header
- Add-plant FAB now only appears on the All plants tab (no longer floats over Thirsty or Care log)
- Unified Thirsty and All plants rows into one flat row style (serif name, mono secondary line, 💧 emoji quick-water button); replaces the old card-vs-row inconsistency

## 2026-04-17 — Ledger Home Screen
- New journal-style home screen replaces the flat plant list
- Header shows week number, month/year, and "X thirsty · Y total"
- "The Week Ahead" strip previews the next 7 days with a moss-green dot for any day that has plants due
  - Stacked emoji avatars show which plants are scheduled (+N pill when overflowing)
  - Tap a day to open a drawer with emoji+name pills; tap any pill to jump to that plant
- Tabbed content: **Thirsty** (default), **Care log**, **All plants**
  - Thirsty: overdue/today plants with a Water pill that logs a watering inline
  - Care log: reverse-chronological feed merging waterings, notes, photos, repots, prunes, fertilizing, rotations, moves — infinite scroll (20 at a time)
  - All plants: existing card grid with sort pills (Date acquired / Name / Type)
- Fully italic serif headline; minimalist cream + moss + terracotta palette

## 2026-04-11 — Note Emoji & Editing
- Emoji picker for care notes: quick-select presets for common activities (🧪 fertilizer, 🪴 repotting, ✂️ pruning, 🔄 rotation, 📦 moving)
- Custom emoji input for any other emoji via keyboard
- Selected emoji displays in the care log timeline instead of generic 📝
- Edit existing notes: tap ✏️ to update text and emoji, preserving the original timestamp
- Deployed to Vercel at plant-tracker-blue.vercel.app

## 2026-04-11 — Watering Features
- Watering history bar chart on plant detail view (collapsible, pure SVG)
  - Toggle between 14-day, 30-day, 90-day, and 360-day ranges
  - Shows watering frequency per time bucket with sage green bars
- Per-plant watering cadence: set how often each plant needs water (e.g. every 7 days, every 21 days)
  - New "Water Every (days)" field on add/edit plant form
  - Home screen urgency borders now use each plant's own interval
  - Orange at 75% of interval, red when due or overdue
- Fix: watering interval input can now be cleared and retyped freely

## 2026-04-07 — Photo Upload
- Add photo capture and upload on plant detail view (camera or file picker)
- Photos compressed to JPEG and stored in IndexedDB with thumbnails
- Photos appear in the care timeline alongside waterings and notes
- Tap a thumbnail to view full-size in a lightbox overlay
- Backup export now has "Export with Photos" option
- Import handles backups with or without photos

## 2026-04-06 — Initial Release
- Plant list with emoji icons and watering status (urgent/due soon/ok)
- Plant detail view with care log timeline (waterings + notes)
- Add/edit plants with name, species type, and emoji picker
- Quick-water button from home grid and detail view
- Settings: JSON backup/restore, clear all data
- Offline-first PWA with IndexedDB storage
- 17 plants pre-configured with species via database migration
