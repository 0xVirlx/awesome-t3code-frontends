# Contributing

Thanks for helping keep this gallery useful.

1. Add or edit an entry in `data.json` (and, if you can, the matching section
   in `README.md`). Each entry needs:
   - title and author credit (GitHub or X handle),
   - the official repository or source link,
   - a short description of what it changes in T3 Code,
   - a screenshot stored under `assets/shots/` when available.
   The [website](https://0xvirlx.github.io/awesome-t3code-frontends/) reads
   `data.json`. Run `scripts/thumbs.sh` after adding screenshots so it gets
   small previews, and `scripts/stars.py` to refresh the GitHub stars that
   set the default order.
2. Only list UI/frontend changes that work with stock T3 Code desktop
   (`View → Use Custom Frontend…`) or clearly mark forks and related tools.
3. Keep screenshots reasonably sized (under ~1.5 MB each) and remove personal
   data from them.
4. Never strip author attribution or replace an official source link with a
   re-upload. If a project moves, update the link instead of duplicating it.

Open a pull request with the change and a one-line reason. Corrections to
credits or links are always welcome.
