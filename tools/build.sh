#!/bin/sh
# Full build: explorer page plus every layer of relatives, in order. Data stays in the vault.
E="${FAMILY_DATA:-$HOME/DavidOS/Notes/Ancestry/assets/explorer}"
python3 -I "$(dirname "$0")/build_portal.py" "$E/lineage.html" "$E/portal_kin.json" "$E/guillaume_merge.json" "$E/portal_kin_public.json" "$E/portal_kin_widen.json" "$E/portal_kin_private.json" "$E/kin_palicay_2026-11-30.json" "$E/kin_palicay_fs.json" "$E/portal_notes_ellis.json" "$E/kin_palicay_2.json" "$E/kin_palicay_fs2.json" "$E/kin_palicay_fs3.json" "$E/kin_palicay_fs4.json" "$E/kin_palicay_fs5.json" "$E/kin_us_2026-12.json" "$E/kin_maternal_2026-12.json" "$E/kin_direct_finney.json" "$E/kin_direct_rosaire.json" "$E/kin_living_bax.json" "$E/kin_living_juppin.json" "$E/kin_living_finney.json" "$@"
