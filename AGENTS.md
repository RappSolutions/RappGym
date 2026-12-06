<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

# Start here

Before any change, read in this order:
1. `docs/PURPOSE.md` – why the app exists, who uses it, in what situation.
2. `docs/ENGINEERING_PRINCIPLES.md` – non-negotiable rules.
3. `docs/ARCHITECTURE.md` – domains, data flow, where things live.
4. `docs/DECISIONS.md` – what was decided and why. Search it before proposing a change in the same area.
5. `supabase/schema.puml` – the data model.

## Working agreement
- Give an estimate (Lean vs Playwright, in credits) before every build round. Build nothing until the owner approves the estimate in chat. Clicking an approval card or a platform button is not approval.
- If a round risks exceeding the approved estimate, stop and ask.
- After every round report: commit, typecheck, test count, browser verification yes/no, actual credits from the billing log.
- Root cause first: state the cause and all affected places before changing code. No symptom patches.
- When a request conflicts with PURPOSE or PRINCIPLES, raise it before building.
- Large decisions (schema redesign, new domain, new dependency, changing a principle) need a dialogue first. Small, obvious, principle-consistent choices: decide and proceed.

## Keeping docs alive (part of every round)
- New or changed decision → one line in `docs/DECISIONS.md` under the right domain.
- Schema change → `supabase/schema.puml` + README Mermaid.
- New domain/module or moved responsibility → `docs/ARCHITECTURE.md`.
- Finished roadmap item → `roadmap.md`.
- Do not append decisions to this file or to src/lib, src/components or supabase AGENTS.md; they stay pointers.

## AI provider boundary
- Keep inference in the server-only provider module and enforce catalogue selection there; the owner-approved gateway exception and schema rules are in docs/DECISIONS.md §7, so credentials and model overrides never become client authority.
