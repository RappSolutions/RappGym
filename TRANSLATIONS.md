# Translations

UI texts live in one JSON file per language under `src/locales/` (`sv.json` types the keys; English is the fallback).
Keys are grouped per screen/component (`log.*`, `settings.*`), shared texts under `common.*`, server messages under `server.*`.

- In components: `const { t } = useLanguage(); t("log.noEntries")`, interpolation `t("x.y", { count })` with `{{count}}` in the JSON.
- Keys are type-checked against `sv.json`; a missing or misspelled key fails the build.
- `src/test/locales.test.ts` fails when a language file lacks or adds keys.
- New language: copy `sv.json` to e.g. `no.json`, translate values (never keys or `{{placeholders}}`), it registers automatically through `import.meta.glob`. Add its metadata row to `languages` (database data, not code); `public-access.integration.test.ts` verifies registry coverage. Native names and optional SVG flags come from that row; a missing flag displays the code.
- Translators can edit the JSON in GitHub's web editor or via Crowdin/Weblate connected to the repo.
- Exercise/category/equipment English text stays in parent columns. Other content lives in `exercise_translations`, `category_translations` and `equipment_translations`, keyed by parent ID and `language_code` with real FKs to parents and `languages`. Missing or blank translated fields fall back to English. Admin forms read all content languages from the database and save parent + translation drafts atomically through security-invoker RPCs. AI history stores the requested UI language with a FK, not a fixed language CHECK.
