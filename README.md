# Family archive

The private family portal served at davidbaxfinney.com.

- `public/index.html` is the sign-in page. Each relative has a login (first name, last initial, birth year) and a password (father's first name, mother's birth year).
- Sign-in is checked by a small Supabase function, `sign_in`, named in `public/site.json`. It stores only password hashes, pauses a login for 15 minutes after 5 wrong tries, and on success returns the key to the archive and the name to view it as.
- `public/portal.bin` is the whole archive, locked with AES-256-GCM. No family data is stored here in readable form, and the key is not in this repository.
- `tools/build_portal.py` turns the explorer page, which is kept outside this repository, into `build/portal.html` and adds each person's own view (`tools/pov.js`).
- `tools/constellation.css` restyles the explorer's own star-map view to match the sign-in page.
- `tools/classic.js` is a second look for the same archive ("Classic"); the switch sits in the header. New looks go there.
- `tools/lock.mjs` signs in as you, fetches the key and locks `build/portal.html` into `public/portal.bin`.

## Publish a new version

```
python3 -I tools/build_portal.py /path/to/lineage.html /path/to/portal_kin.json /path/to/more.json ...
node tools/lock.mjs
git add public/portal.bin && git commit -m "Update the archive" && git push
```

The list of logins is built outside this repository and loaded into the `private.members` table.
