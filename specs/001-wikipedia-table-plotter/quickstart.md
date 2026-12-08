# Quickstart (validation guide)

Prerequisites: Node.js ≥ 20, npm.

1. `npm install`
2. `npm test`: expect all tests passing, offline.
3. `npm run build && npm link && wtp "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" --out output`: expect exit 0 and two PNGs, `output/wikipedia_table_1.png` (indoor) and `output/wikipedia_table_2.png` (outdoor).
3a. `wtp --help`: expect usage text and exit 0.
4. Failure checks (see [contracts/cli.md](contracts/cli.md)):
   - `wtp not-a-url` → exit 2
   - `wtp https://en.wikipedia.org/wiki/Nonexistent_page_xyz` → exit 3
   - a page with no tables (e.g. `https://en.wikipedia.org/wiki/Foo`) → exit 4
   - a page whose tables have no numeric column → exit 5 (covered by `tests/unit/cli.test.ts`)
   - `wtp https://en.wikipedia.org/wiki/Foo --out /proc/nope` → exit 4 (no table). An unwritable folder with a page that has tables → exit 6.

Optional: `npm link` once, then run `wtp <url> --out my-folder` from anywhere, with no `--`. (`npm start` needs `npm start -- <args>`, because npm would otherwise treat `--out` and `--help` as its own flags.)
