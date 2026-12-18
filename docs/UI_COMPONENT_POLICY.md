# UI Component Policy

**Liquid Glass UI** is the mandatory default interactive component library for MILEPOST.

- **Protected directory**: `src/components/liquid-glass/` must **never** be modified, rewritten, simplified, or edited.
- **Plain layout panels**: Editorial cards, sidebars, map regions, charts, and typography remain plain HTML/CSS elements. Reserve Liquid Glass for interactive controls.
- **One `GlassActionButton` per screen**: Reserved for the primary async commit action (`Add Journey` / `Save changes`).

---

## Installed Liquid Glass Inventory

### Core Barrel (`@/components/liquid-glass`)
- `GlassButton` — Standard press actions, secondary buttons, icon buttons, and router links (`asChild`).
- `GlassActionButton` — Primary async action with gooey droplet merge (`onAction`, `pendingLabel`, `successLabel`, `errorLabel`).
- `GlassTabs` — Segmented controls with travelling glass lens (`options`, `value`, `onValueChange`).
- `GlassButtonGroup` / `GlassButtonGroupItem` / `GlassButtonGroupSeparator` — Grouped related actions.
- `GlassBadge` — Short single-word glass badge.
- `GlassSlideToConfirm` — Deliberate slide-to-confirm track.
- `GlassCard` — Frosted glass content card over colour/motion (never for layout containers).

### Standalone Modules (`@/components/liquid-glass/<module>`)
- `GlassSelect` (`@/components/liquid-glass/glass-select`) — Selection menus with stretching glass popup.
- `GlassInput` (`@/components/liquid-glass/glass-input`) — Text and numeric inputs with clearable droplet.
- `GlassSearch` (`@/components/liquid-glass/glass-search`) — Layered search field.
- `GlassDialog` (`@/components/liquid-glass/glass-dialog`) — Modal dialogs (`GlassDialog`, `GlassDialogContent`, `GlassDialogTitle`, `GlassDialogDescription`, `GlassDialogClose`).
- `GlassToaster` / `toast` (`@/components/liquid-glass/glass-toast`) — Toast notification region and imperative `toast()` API.
- `GlassDropdownMenu` (`@/components/liquid-glass/glass-dropdown-menu`) — Dropdown action menus.
- `GlassPopover` (`@/components/liquid-glass/glass-popover`) — Unfolding popovers.
- `GlassMenu` (`@/components/liquid-glass/glass-menu`) — Context/option menus.
- `GlassAccordion` (`@/components/liquid-glass/glass-accordion`) — Expandable glass pills/cards.
- `GlassDateReel` (`@/components/liquid-glass/glass-date-reel`) — Drum-style date/time picker.

### Controls (`@/components/liquid-glass/controls/*`)
- `Switch` (`@/components/liquid-glass/controls/Switch`) — On/off toggle with swelling glass lens.
- `Checkbox` (`@/components/liquid-glass/controls/Checkbox`) — Glass-capped checkbox.
- `RangeSlider` (`@/components/liquid-glass/controls/RangeSlider`) — Range slider with glass thumb.

---

## Application Component Mapping

| Application Element | Required Component | Import Path |
|---|---|---|
| Primary async save (`Add Journey`) | `GlassActionButton` | `@/components/liquid-glass` |
| Standard buttons & icon buttons | `GlassButton` | `@/components/liquid-glass` |
| Router action links | `GlassButton asChild` | `@/components/liquid-glass` |
| Segmented tabs / view toggles | `GlassTabs` | `@/components/liquid-glass` |
| Grouped prev/next or toolbar actions | `GlassButtonGroup` | `@/components/liquid-glass` |
| Geek Mode toggle | `Switch` | `@/components/liquid-glass/controls/Switch` |
| Text & numeric inputs | `GlassInput` | `@/components/liquid-glass/glass-input` |
| Selection menus | `GlassSelect` | `@/components/liquid-glass/glass-select` |
| Modal dialogs | `GlassDialog` | `@/components/liquid-glass/glass-dialog` |
| Toast notifications | `GlassToaster` + `toast` | `@/components/liquid-glass/glass-toast` |

---

## Documented Exceptions

1. **Multi-line personal notes (`<textarea>`)**: Liquid Glass UI does not ship a multi-line `<textarea>` component (`GlassInput` wraps single-line `@ui-sdk/react/input`). A styled `<textarea>` is permitted for multi-line journey notes.
2. **Calendar date input (`<input type="date">`)**: Native `<input type="date">` is permitted for fast keyboard/browser-native calendar date picking (`YYYY-MM-DD`) in `AddJourneyModal`, as `GlassDateReel` is a drum wheel suited for mobile time/date scrolling rather than rapid desktop calendar entry.
3. **Hidden `<input type="file">`**: Programmatically triggered hidden file input for JSON backup import in Settings.
4. **MapLibre GL JS internals**: Map markers and navigation controls inside `TravelMap.tsx` and `MapPinPicker.tsx` are managed by `maplibre-gl`.
5. **Wrapped progress indicator**: The thin 4px story progress bar segments in `WrappedPage.tsx` are non-button visual indicators/links.

