# Family: Explained

The private family site served at davidbaxfinney.com: everyone in the family, and how each person is related, seen from the signed-in person's own place.

## How it fits together
- `public/index.html` is the sign-in page (English and French). Each relative has a login (first name, last initial, birth year) and a password (father's first name, mother's birth year). "Keep me signed in" holds the session on that device for 30 days.
- Sign-in, profiles and uploads run on a small Supabase project named in `public/site.json`:
  - `sign_in` checks the password hash, pauses a login for 15 minutes after 5 wrong tries, and returns the archive key, the person's name and a session token.
  - `family` and `save_profile` read and save each person's own profile (bio, where they live, contact links).
  - the `family` edge function hands out one-time upload links into a private storage bucket, for profile photos and for anything a relative sends in. Sent items wait in the `private.submissions` table for review.
- `public/portal.bin` is the whole archive, locked with AES-256-GCM. No family data is stored here in readable form, and the key is not in this repository.
- `tools/build_portal.py` turns the explorer page, which is kept outside this repository, into `build/portal.html`, layering the scripts below onto it.
- `tools/pov.js`: who is viewing. Every relationship label, and "how are these two related", is worked out from that person's place.
- `tools/styles.js`: the list of styles, the one menu every style carries, and the shared person cards.
- `tools/share.js`: profile pages, "add or correct something" with file uploads, and "the family today".
- `tools/sharecard.js`: a share card, an image of how two people are related, in three formats and three looks.
- `tools/story.js`: story mode, one story at a time with the map moving behind it. `tools/livemap.js`: a map of where relatives say they live now.
- `tools/welcome.js`: one short welcome a day: upcoming birthdays, how complete your branch is, and an invitation to add your own side.
- One site, one look. `tools/tabs.js` groups everything under four tabs (Family, Journeys, Stories, DNA) with a second row for the views inside each.
- Two separate choices:
  - Theme, night or day, is a button in the header and applies to the whole site (`fp.theme`).
  - Map style is a switch on the page it belongs to: Family has "Star map / Old map" (`fp.fstyle`), Journeys has "Map / Old map" (`fp.jstyle`). These are ways of drawing the same page, not different pages.
- Family: the star map (`tools/starmap.py` changes how the explorer draws it), the family tree (`tools/tree.js`) or the whole family as one list (`tools/everyone.js`): by branch, or by how closely each person is related to the viewer.
- Journeys: one page (`tools/oldmap.js`) with Voyages, Places and People beside a map, drawn as the old chart or in the night or day theme.
- Stories: stories, characters, origins, the timeline (`tools/timeline.js`) and story mode (`tools/story.js`).
- The header holds the theme button, settings (text size, language) and your picture, which opens your profile panel.
- `tools/lock.mjs` signs in as you, fetches the key and locks `build/portal.html` into `public/portal.bin`.
- A link ending in `#p=<number>` or `#k=<name>` opens one person after sign-in.

## Publish a new version

```
python3 -I tools/build_portal.py /path/to/lineage.html /path/to/portal_kin.json /path/to/more.json ...
node tools/lock.mjs
git add public/portal.bin && git commit -m "Update the archive" && git push
```

The list of logins is built outside this repository and loaded into the `private.members` table.
