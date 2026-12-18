# Liquid Glass UX and Performance Changes

## Scope

- Keep the installed Liquid Glass implementation unchanged; fix its use at application call sites.
- Remove unintended page and panel overflow while preserving intentional, accessible scrolling.
- Keep dialogs and overlays within the viewport and their intended interaction context.
- Reduce unnecessary map and live-glass rendering work.
- Require a slide-to-confirm action before entering on the first visit, then remember completion in this browser.

## Acceptance Criteria

- [x] First visit shows a full-screen slide-to-enter state before application routes or maps mount.
- [x] Completing the slide enters the app; reloading in the same browser skips the gate.
- [x] Tested mobile and desktop layouts have no unintended overflow; long page lists retain intentional scrolling.
- [x] Long dialog content scrolls inside its bounded body, and dialog controls remain reachable at short viewport heights.
- [x] Map interactions, journey routes, and overlays continue to work after rendering changes.
- [x] Live glass remains only on map-backed surfaces where the backdrop can move, and those maps preserve the canvas buffer for snapshot sampling.
- [x] `npm run build`, `npm test`, and `npm run audit:ui` pass.

## Implementation Notes

- Use the existing `GlassSlideToConfirm`; do not recreate or modify Liquid Glass components.
- Persist entry completion under an app-specific `localStorage` key.
- Keep the map unmounted until after entry confirmation.
- Do not globally hide scrollbars to mask layout overflow.

## Verification Notes

### Automated Checks

- `npm run build`: passed. The initial app chunk is ~454 KB (154 KB gzip), down from ~2.79 MB (828 KB gzip). Routes/providers (~1.24 MB) load after entry; MapLibre (~1.06 MB) loads when the map is needed. Vite's 500 KB advisory now applies only to the deferred MapLibre chunk.
- `npm test`: passed, 16 tests across 2 files.
- `npm run audit:ui`: passed, 0 violations.
- Touched-file diagnostics: no errors.

### Manual Checks

- [x] First-visit slide and reload persistence: confirmed a fresh browser shows the gate, sliding enters, and reload skips it.
- [x] Viewport overflow: no page overflow on the gate at 390×844, Atlas at 390×844 and 1440×900, or Wrapped at 390×600, 390×844, and 1440×900. Long Places content remains scrollable.
- [x] Dialogs: Add Journey and its nested map picker stay in the viewport at 390×844; Escape closes only the picker and restores focus. Place editor and map picker stay bounded at 390×340; editor fields scroll inside the dialog and its actions remain available.
- [x] Maps: MapLibre loads after entry; Atlas marker selection updates the inspector; Wrapped's atlas slide mounts its own map. The shared and export maps preserve their drawing buffers so glass snapshots can sample their canvases; pin-picker maps keep the default off.

## Follow-up: Glass Cards and Scrollbars

- Converted the remaining repeated Atlas journey and Statistics comparison tiles to `GlassCard`, keeping their parent inspector/section as plain layout panels to avoid nested cards.
- Hid scrollbar chrome across browsers while preserving scroll interaction. At 512×900, the navigation still scrolls its 4px overflow and the Atlas destination list scrolls its 154px overflow; both scrollbars are visually hidden.
- `npm run build`, `npm test` (16 tests), and `npm run audit:ui` pass. Vite's large-chunk advisory remains limited to the deferred MapLibre bundle.

## Follow-up: Translucent Glass

- Lowered dark glass tint and increased frost blur across content cards; changed the newly converted Atlas and Statistics tiles to clear glass.
- Fixed `.maplibregl-canvas-container` sizing in app CSS so Liquid Glass snapshots can traverse and sample the WebGL canvas. Kept `preserveDrawingBuffer` enabled only on maps with live glass or image export.
- Browser check at 613×854 confirmed map pixels appear through the Wrapped `GlassCard`; the card no longer renders as a flat black fallback.