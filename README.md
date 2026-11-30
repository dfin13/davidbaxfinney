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
- Styles, each a different way to see the same archive:
  - Constellation: the explorer's own futuristic star map (the default). `tools/tabs.js` groups its seven views under four tabs. `tools/starmap.py` changes how it draws: every relative has a star, the living breathe, older generations recede, and surnames run along the lines they were carried down, appearing as you zoom in.
  - Old chart (`tools/oldmap.js`): an antique sea chart of places and voyages, with a replay.
  - Family tree (`tools/tree.js`): one couple and everyone descended from them.
  - Timeline (`tools/timeline.js`): births, voyages and stories on one line of years.
  - Classic (`tools/classic.js`): plain lists.
- `tools/lock.mjs` signs in as you, fetches the key and locks `build/portal.html` into `public/portal.bin`.
- A link ending in `#p=<number>` or `#k=<name>` opens one person after sign-in.

## Publish a new version

```
python3 -I tools/build_portal.py /path/to/lineage.html /path/to/portal_kin.json /path/to/more.json ...
node tools/lock.mjs
git add public/portal.bin && git commit -m "Update the archive" && git push
```

The list of logins is built outside this repository and loaded into the `private.members` table.
