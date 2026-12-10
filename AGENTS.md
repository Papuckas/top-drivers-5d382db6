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

## Project rules
- The imported game lives in `src/game/` and renders from `src/routes/index.tsx` and `src/routes/$.tsx` (ssr: false); the game keeps its own `*.php` screen paths, so the splat route must stay. Why: the game navigates with history.pushState.
- tsconfig turns off noUncheckedIndexedAccess / exactOptionalPropertyTypes / noPropertyAccessFromIndexSignature. Why: imported game code was written without them.
- Game accounts use username+password; `src/game/lib/api.ts` maps usernames to an internal email domain with auto-confirm on. Why: the original game had no emails.
- Game rules (DNF, AI difficulty caps) are pure functions in `src/game/engine/` with tests in `src/test/game-rules.test.ts`.

- Keep the game context and hook in `src/game/state/gameContext.ts`, separate from the provider implementation; this preserves a shared context identity during hot updates.
- Preserve catalog tombstones on every catalog synchronization; otherwise editing another car revives removed models.
- Urban tower footprints (not just centers) stay at least 65 scene units from every road sample and TV lateral zoom is capped; this keeps the moving camera corridor clear.
- Race surface detail maps are deterministic local canvas textures, tracked by the scene disposer; this avoids remote loading failures and texture leaks between rounds.
- Race canvases expose data-scene-ready after drawing; browser checks must wait for a real rendered frame.

- Campaign itineraries are explicit five-round themes keyed by stable stage IDs in campaignThemes; normalize them before selecting opponents so maps and AI suitability stay aligned while save progress stays compatible.
- New track archetypes need catalog sectors and explicit 3D control points; reuse disposer-owned surface textures and surface-aware scenery so physics, previews and resource cleanup remain consistent.
- Terrain vertices must remain below the minimum road elevation throughout a road-width plus grid-diagonal envelope; this prevents terrain triangles intersecting sloped roads and hairpins.
- Admin thematic series are shared RLS-protected race_series rows with stable race IDs; player completion uses those IDs and AI randomization reserves remaining slots within a total team budget.
- Built-in and admin thematic races share ThematicRaceCard and allow independent entry; raceCounts derives menu totals and completion from current IDs so removed races and stale saves cannot inflate counts.
- Race requirements use a shared pure matcher for admin configuration and player eligibility; quick selection searches complete, track-scored teams under the effective player RQ limit to avoid greedy filler picks.
