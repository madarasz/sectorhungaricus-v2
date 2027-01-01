# Redesign 2027

Status: all 6 phases (section 8) are implemented. Work branch: `redesign-2027`.

- Mockups: [design canvas](https://claude.ai/artifact/GWVGQrYvno9wjrHkZcoPe2) (private), page "Chosen mix"
- Logo, colours and font: [branding/README.md](../branding/README.md)

## 1. Decisions

| Topic | Decision |
| --- | --- |
| Home page | Sticker design with cut-out miniatures |
| Choose a Kill Team | Current page structure, new colours, no cut-outs and no rotation |
| Tournament results | Bar chart of the most played teams. No top 3 bars. Invitational winners and concluded tournaments are full-width blocks |
| Calendar | "Next game" design with a date strip. Month view as an option on desktop |
| Light/dark switch | Removed. The site has one fixed look |
| Painting | Own item in the main menu, next to Kill Team |
| Regular events | Google Calendar |
| Highlighted events | CMS: foreign tournaments and events outside the regular schedule |
| Calendar access | Free Google API key. The browser reads the calendar on each visit |
| Seat reservation | "Reserve a seat" on each event. Contrast Phase: BCP event page. Metagames: event calendar of the store |

## 2. Pages

### Home

| Desktop | Phone |
| --- | --- |
| <img src="redesign/home-desktop-v3.webp" width="520" alt="Home page on desktop"> | <img src="redesign/home-phone-v3.webp" width="180" alt="Home page on a phone"> |

Sections, from top to bottom:

1. Gold hero: title, text, Discord button, link to the calendar, large logo.
2. "Come and play": the next three events, one of each event type. A new player sees a beginner event even if two club days come first.
3. "Which team are you?": link to Choose a Kill Team.
4. "What is Kill Team?" and "Painting": two image links.

The logo is never higher than the title. On a phone, the logo is small and at the right of the title. The two miniatures are at the right of the two buttons. The gold area thus stays short.

The red area shows two miniatures on a phone, up to four on a tablet and all of them on desktop. The side of the screen never crops a miniature.

The footer of all pages lists all subpages of each topic, and the links to Calendar, About, Support and Discord. On a phone, the footer shows only the logo and the note, because the phone menu has the links.

Only this page uses the jagged sticker style. The class `sticker-style` around the page switches it on, so the same blocks on another page have straight edges.

The cut-out images are ready: `public/uploads/cutout-<team>.webp`, 27 teams, transparent background, about 945 px on the long side. Blades of Khaine has no cut-out, because the store shows only parts of the models. The photos are the Warhammer store photos that the team cards use.

### Calendar

| List view | Month view (desktop only) | Phone |
| --- | --- | --- |
| <img src="redesign/calendar-desktop-v3.webp" width="360" alt="Calendar list view"> | <img src="redesign/calendar-month-desktop-v3.webp" width="360" alt="Calendar month view"> | <img src="redesign/calendar-phone-v3.webp" width="140" alt="Calendar on a phone"> |

- The top shows the next event with a large date and two buttons: "Reserve a seat" and "Ask on Discord".
- The strip shows the next 8 events after the event at the top. "Show more dates" adds the next 8. A tablet shows them in rows of 4. Gold is a club day, charcoal is a beginner event, red is a tournament. The type is also written on each day.
- Each day has a "Reserve a seat" link. If the booking is not open yet, the day shows "Booking opens later" (see section 5).
- The List/Month switch is visible from the `xl` breakpoint (1280 px). Month is the default there. The URL keeps the list state: `?view=list`. Smaller screens always show the list.
- "Event highlights" shows the events from the CMS: the name of the event in large text, then the date and the city.

### Choose a Kill Team

| Desktop | Phone |
| --- | --- |
| <img src="redesign/choose-a-team-desktop-v3.webp" width="520" alt="Choose a Kill Team on desktop"> | <img src="redesign/choose-a-team-phone-v3.webp" width="180" alt="Choose a Kill Team on a phone"> |

- Order on all screens: questions, team preview, number of teams, card grid.
- The team preview is always between the questions and the grid. It does not open between the card rows.
- After a click on a card, the page scrolls to the preview and the card gets a gold frame. After "Close", the page scrolls back to the card.
- Without a selected team, there is no preview and no empty space.
- Other changes: colours, font, square white cards, round filter chips. A selected chip is gold.
- The filter logic, the URL parameters, the CMS labels and the team data do not change.
- The mockup shows one image in the preview. The site keeps both images.

### Tournament results

| Desktop | Phone |
| --- | --- |
| <img src="redesign/results-desktop-v3.webp" width="520" alt="Tournament results on desktop"> | <img src="redesign/results-phone-v3.webp" width="180" alt="Tournament results on a phone"> |

- Order on all screens: invitational winners, filters, table, concluded tournaments, most played teams. This is the current order.
- All blocks use the full width of the content column. Nothing is at the side of the table.
- The winners are one red bar with the seasons side by side.
- The filters stay: season, list and the checkbox for players with fewer tournaments. If all players of a season are in the ranking (minimum 1 tournament), the checkbox is hidden.
- The bar chart uses the faction data that the page already has. On a phone, the team name is above its bar.
- On a phone, the table hides "W–D–L" and "Tournaments".

### Painting

| Desktop | Phone | Phone menu |
| --- | --- | --- |
| <img src="redesign/painting-desktop-v3.webp" width="520" alt="Paints page with the open Painting menu"> | <img src="redesign/painting-phone-v3.webp" width="160" alt="Paints page on a phone"> | <img src="redesign/menu-phone-v3.webp" width="160" alt="Main menu on a phone"> |

This is the layout for all text subpages. It uses only standard content blocks.

## 3. Navigation

Main menu: **Calendar, Kill Team ▾, Painting ▾, Support us**, and the language switch HU/EN.

- Kill Team and Painting are topics. Each topic opens a list of its subpages.
- The menu comes from the CMS: topics in their `order`, and subpages in their `order`. `hide-from-menu` and `menu-title` work as they do now.
- In a topic, desktop shows a side menu with the subpages. Phone and tablet show no second menu, because the main menu button has the same links. (Some phone mockups still show a row of subpages below the header.)
- At the end of a subpage, a link opens the next subpage of the topic.
- A third topic later needs only a new CMS entry.

How Painting changes in the CMS:

- The `games` collection gets the label "Topics". The subpage field "Game" gets the label "Topic".
- The folder, the field names and the page addresses do not change. No redirects are necessary.
- The Painting topic gets the titles "Painting" and "Festés". Now they are "Painting / Hobby" and "Festés / Hobbi".

The texts that all pages show (menu label, commission badge, footer note) are in the CMS collection "Settings" (`content/settings/site.{en,hu}.md`).

## 4. CMS and content blocks

### Principle

Editors build all pages from content blocks. The `pages` collection (Home, Calendar) gets the same `content_blocks` list as `subpages`. A YAML anchor in `config.yml` prevents a second copy of the block definitions.

All texts of a block come from the CMS. The code has no default texts and no locale-dependent strings. This also removes the current fixed strings on the home and calendar pages (for example "Nemsokára"/"Soon" and "liga"/"verseny").

### Blocks that change

| Block | Used now (en pages) | After the redesign |
| --- | --- | --- |
| `text_block` | 18 | Stays. Styles: `normal`, `intro`, `highlight`, `columns`, `small-print` |
| `hero_block` | 6 | Removed. Use `text_block` with the style `intro` |
| `two_column_block` | 4 | Removed. Use `text_block` with the style `columns` |
| `page_reference_block` | 2 | Removed. Use `tournament_results` and `map_block` |
| `gallery_block` | 5 | Stays, new look |
| `artist_block` | 6 | Stays, new look |
| `kill_team_chooser` | 1 | Stays, new look |
| `bcp_player_tracker` | 1 | Stays, new look |

- A gallery has the new field "Product photos". It shows the whole photo on a white card with its caption.
- The style `highlight` replaces `bordered`. It is a charcoal panel.
- With the style `columns`, each `###` heading starts a new column on desktop. On a phone, the columns are below each other. If three columns do not fit, the third one is below the second one. To put more than one heading in a column, separate the columns with horizontal lines (`---`). Then the third column uses the full width on a tablet. The Calendar page uses this: Club Days and Beginner Events, Tournaments and Leagues, Venues. One text field replaces two, and three columns are possible.
- `page_reference_block` asks the editor for a file path of the code. It also loads the content only in the browser. The two new blocks remove both problems.

### New blocks

| Block | Page | Fields |
| --- | --- | --- |
| `banner_block` | Home | Colour, title, text, buttons (label, link), show logo, cut-out images |
| `next_events` | Home | Title, number of events, link label |
| `link_cards` | Home, subpages | List of image, title, text, link, link label |
| `event_calendar` | Calendar | Labels, event types, venues (see section 5) |
| `tournament_results` | Results | Labels, winners (season, name) |
| `map_block` | I want to play | Title, Google My Maps ID |

This is 6 new blocks for 3 removed blocks. `banner_block` and `link_cards` are general. The other four show data.

### Highlighted events

The `tournaments` collection gets the label "Highlighted events".

| Field | Change |
| --- | --- |
| `title`, `date`, `url` | Stay |
| `city` | New. The calendar shows it as the large text |
| `type` | New. One of the event types |
| `game` | Removed |

Past entries need no changes, because the site shows only future events.

## 5. Google Calendar

### How the site gets the data

```
Google Calendar ──► Calendar API ──► build: first content in the HTML
                                 └─► browser: fresh data on each visit
CMS "Highlighted events" ──► build ──► merged with the Google events
```

- One function in `src/lib/calendar.ts` reads the events. The build and the browser use the same function. The BCP player tracker already uses this pattern (`src/lib/bcp.ts`).
- The build puts the events in the HTML. Search engines and the first paint use them.
- The browser then reads the calendar again and updates the page. A change in Google Calendar is visible without a new build.
- If the browser request fails, the page keeps the events from the build.
- The browser calculates "today" and "tomorrow" in the time zone Europe/Budapest.

Request:

```
GET https://www.googleapis.com/calendar/v3/calendars/{calendarId}/events
    ?key={apiKey}&singleEvents=true&orderBy=startTime&timeMin={one day ago}&timeMax={end}
```

`singleEvents=true` changes a repeating event into single dates. The current calendar has 4 repeating events.

### Why an API key is necessary

The public iCal address of the calendar works without a key, but it sends no CORS header. A browser cannot read it from our site. The Calendar API sends the header.

The use is free. Google gives [10,000 requests per minute for each project](https://developers.google.com/workspace/calendar/api/guides/quota), which is far above our traffic. Parameters: [Events: list](https://developers.google.com/workspace/calendar/api/v3/reference/events/list).

### Setup

The key exists. It is in `.env.local` as `NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY`. Test on 30 December 2026:

| Request from | Result |
| --- | --- |
| `http://localhost:3000` | Works |
| `https://sectorhungaricus.hu` | Works |
| No website (a build without a `Referer` header) | Refused (403) |
| Netlify preview address | Refused (403) |
| Other website | Refused (403) |

Thus:

- The build must send the header `Referer: https://sectorhungaricus.hu/`. With this header, a request outside a browser works.
- `www.sectorhungaricus.hu` redirects to the main domain, so it needs no entry.
- The key is also in the Netlify environment variables. Without it, the live site has only the highlighted events.
- Optional: add the Netlify preview address to the allowed websites of the key. Without it, a preview shows only the events from its build.

The key is visible in the browser. This is normal for this type of key. The website restriction protects it. The key can read only public calendars.

### Reserve a seat

Each venue has its own way to reserve. The CMS stores it in the `event_calendar` block, in a list "Venues":

| Field | Metagame Klub | Contrast Phase |
| --- | --- | --- |
| Words in the Google location | Metagame | Contrast Phase |
| Name on the page | Metagame Klub | Contrast Phase |
| Reservation website | Metagames calendar | Best Coast Pairings |
| Text in the reservation title | Kill Team | contrast |

The site finds the link in this order:

1. An event on the reservation website of the venue, on the same day and with the text in its title. On BCP, the start time must also be the same.
2. A BCP link in the description of the Google event. Tournaments at other places use this.
3. No link: the page shows "Booking opens later". If this is the large event at the top, "Ask on Discord" becomes its red button.

**Metagames.** The calendar page of Metagames loads its events as JSON. Each event has an ID, a title and a start time, and `https://www.metagames.hu/versenynaptar?esemeny={id}` opens it:

```
GET https://www.metagames.hu/versenynaptar?-.1-calendar
    &start={today}&end={end}&timezone=Europe%2FBudapest
```

The answer has no CORS header, so a browser on our site cannot read it. The Netlify function `netlify/functions/metagames-events.mts` reads it and gives it to the browser. All visitors share one answer for 5 minutes, so Metagames gets few requests. The build reads Metagames directly. `next dev` has no Netlify functions, so locally the links come from the server when the page loads.

**BCP search.** BCP has a search in the API that the site already uses for the player tracker. It needs no login, and a browser on our site can call it. One request returns all Contrast Phase events:

```
GET https://newprod-api.bestcoastpairings.com/v1/events
    ?gameSystemId=kQGCslQaL7&searchString=contrast
    &startDate={today}&endDate={end}&sortKey=eventDate&sortAscending=true&limit=100
```

`kQGCslQaL7` is Kill Team. The filters for country and place had no effect in the test. `searchString` works.

I compared the Contrast Phase events in Google Calendar with BCP, from October to December 2026. BCP had an event at the same date and time for 9 of the 10 past events. The search did not return the Invitational.

**No weekly task is necessary.** The organizers make the BCP event of a club day only 2 to 6 days before the date. A weekly task would find many of them too late. The browser asks BCP on each visit, at the same time as Google, so a new BCP event is visible immediately. There are no event IDs to store.

The BCP API is not documented for the public. If BCP changes it, the reservation links of Contrast Phase disappear, but the events stay on the page.

### Event types

Google Calendar has no type field. The site finds the type from words in the event title. The words are in the CMS, in the `event_calendar` block:

| Type | Words in the title | Colour |
| --- | --- | --- |
| Tournament | verseny | Red |
| League | liga | Red |
| Beginner event | kezdő, rookie | Charcoal |
| Club day | klub, club, gameday | Gold |

I tested these words on the 28 entries of the calendar on 30 December 2026. The newer entries "Meta Klub Nap" and "Meta Kezdő Nap" also get the correct type. Each entry gets exactly one type, but two entries need care:

- "Age of Sigmar - Contrast Phase Club/Gameday" became a club day. It is not a Kill Team event. Rule: show only events that have "Kill Team" in the title.
- "Contrast Phase Season 4 - jelentkezési határ" became a league. It is a registration deadline.

Other rules:

- An event without a known word shows its Google title and a neutral colour.
- Club days and beginner events show the type name from the CMS. The page can thus be English, although the Google titles are Hungarian.
- Tournaments and leagues show the type name and the event name.
- The venue is the first part of the Google location.
- Addresses in Budapest show the district: "Budapest XIII. district". The second and the third digit of the postal code (1132) give the number. The text around it is a label in the CMS.

### Same event in both sources

"Ordo Arrabona #3" is in Google Calendar and in the CMS. The site compares the BCP links. If they are equal, the site shows one event with the title and the city from the CMS.

## 6. Mobile layout

- All pages work from 360 px. The mockups have no horizontal overflow at 360, 390, 768 and 1440 px.
- Touch targets are at least 44 px high.
- On a phone, "Reserve a seat" is below the time and place of each date. The full row is the link.
- The phone menu opens on the full screen. Topics open and close in the menu.
- The date strip becomes a vertical list. The month view is not available.
- The question panel of Choose a Kill Team opens from a "Filters" button, as it does now.
- Tables hide columns that are not essential.

## 7. Logo on light pages

On cream and white, the site uses the charcoal drawing without the gold background (`mark-charcoal.svg`). The gold logo is only on charcoal: footer and phone menu. The cream logo is only in the gold hero of the home page.

## 8. Implementation plan

Each phase can go live alone. The first phase changes the look of all pages.

1. **Base** (done): colours, fonts, logo, header, menu, footer. Remove the theme switch, `ThemeContext`, the dark colours and `tests/theme.spec.ts`. Change the CMS labels to "Topics".
2. **Text blocks** (done): new `text_block` styles, new look of galleries and artists. Move the content from the removed blocks, English and Hungarian. Add `map_block`.
3. **Choose a Kill Team** (done): new look. The team preview is between the questions and the card grid on all screens.
4. **Tournament results** (done): `tournament_results` block, bar chart, winners bar.
5. **Calendar** (done): `src/lib/calendar.ts`, BCP search in `src/lib/bcp.ts`, `event_calendar` block, highlighted events. The key is in Netlify.
6. **Home** (done): `banner_block`, `next_events`, `link_cards`. The About page has the same plain text look as the other pages. The BCP player tracker has the new colours.

Tests:

- Test the event type, the venue, the BCP match, the merge and the date logic without a page, as in `tests/kill-team-chooser-logic.spec.ts`.
- Page tests must not call Google or BCP. Use a fixed answer from `tests/fixtures.ts`.
- Read the expected texts from the content files.

## 9. Open points

1. **Logo**: the SVG files are a new drawing of the concept sheet. Use the original file if the designer has one.
