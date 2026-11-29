# Family archive

The private family portal served at davidbaxfinney.com.

- `public/index.html` is the sign-in page. It opens `public/portal.bin` in the browser with the family password.
- `public/portal.bin` is the whole archive, locked (AES-256-GCM, key from the password by PBKDF2). No family data is stored here in readable form.
- `tools/build_portal.py` turns the explorer page, which is kept outside this repository, into `build/portal.html` and adds the "who are you" view (`tools/pov.js`).
- `tools/classic.js` is a second look for the same archive ("Classic"); the switch sits in the header. New looks go there.
- `tools/lock.mjs` locks `build/portal.html` into `public/portal.bin`.

## Publish a new version

```
python3 -I tools/build_portal.py /path/to/lineage.html /path/to/portal_kin.json
node tools/lock.mjs
git add public/portal.bin && git commit -m "Update the archive" && git push
```

Changing the password is the same steps with a new password. Anyone holding the old one can still open old copies, so pick a long one.
