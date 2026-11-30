#!/bin/sh
# Full build: explorer page plus every layer of relatives, in order. Data stays in the vault.
E="${FAMILY_DATA:-$HOME/DavidOS/Notes/Ancestry/assets/explorer}"
python3 -I "$(dirname "$0")/build_portal.py" "$E/lineage.html" "$E/portal_kin.json" "$E/guillaume_merge.json" "$E/portal_kin_public.json" "$E/portal_kin_widen.json" "$@"
