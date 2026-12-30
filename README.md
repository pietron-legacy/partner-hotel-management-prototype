# Partner Hotel Management: interactive prototype

A clickable prototype of the Partner Hotel Management design in Fever Zone. Operators load each partner hotel's contract here, and the hotel's own staff change it day by day.

**Open it here: https://pietron-legacy.github.io/partner-hotel-management-prototype/**

It is a design prototype, not production code. There is no server, no login and no real data: hotels, bookings, costs, people and emails are made up.

## Open it

Use the link above, or download the folder and double-click `index.html`. There is nothing to install or build.

To serve it locally instead:

```bash
python3 -m http.server 4179
```

Then open http://localhost:4179.

## What to try

Click **Prototype guide** at the bottom left. It lists every flow, with the number of the matching Figma screen (H1 to H18), and lets you:

- sign in as someone else
- reset the sample data

| Signed in as | Can do |
|---|---|
| Amelia Reed, operator | Everything, for every hotel |
| Emma Clarke, hotel staff | Raise allotment and costs, not lower them. Change release periods, stop and reopen sales |
| Daniel Moss, hotel staff | Allotment, release periods and sales. No costs |
| Sofia Grant, hotel staff | Costs only |
| Oliver Shaw, hotel staff | Allotment only |

Changes are kept in your browser and show up in the Activity log. Nobody else sees them. Today is always Tuesday 2 February 2027.

## Not in the design yet

The prototype needed an answer for these, so what it does is a proposal:

- **Saving hotel details:** a bar with Save changes and Discard appears after an edit, and leaving the page asks first.
- **Deleting a hotel:** asks for confirmation.
- **Confirmation messages** after saving.
- **New room types** start with 1 to 2 guests and adults.
- **Set one value** starts from the highest base allotment when the ticked room types have different ones.
- **Release period in the Year view** uses the same colours as in the two-month view.
- **Search a place:** finds a few made-up places. It isn't connected to Google Maps.
- **Settings**, the app menu and the entity menu don't open anything.

Resort rates, rate codes and markups are left out until the requirements are defined.

## Files

| File | What it holds |
|---|---|
| `index.html` | The page |
| `css/styles.css` | Colours, type and layout |
| `js/data.js` | Sample hotels, people and log, and date helpers |
| `js/store.js` | Rules: statuses, costs, availability, log |
| `js/parts.js` | Shared pieces: buttons, fields, tags, date picker |
| `js/hotels.js` | Hotels, Details, Room types and their windows |
| `js/calendars.js` | Costs and Availability |
| `js/log.js` | Activity log |
| `js/guide.js` | The Prototype guide |
| `js/app.js` | Pages, clicks and keyboard |

The Montserrat and Roboto Mono fonts are included under the SIL Open Font License (`fonts/LICENSE.txt`).
