# FRONTEND_STYLING

This document defines CSS authoring and style file placement rules for `web-frontend`.

## Core Principles

- Use CSS Modules for page and component styles.
- Keep global CSS minimal.
- Do not add feature styles to `App.css`.
- Put style files next to the page or component that owns them.

## Current Style File Roles

```text
src/index.css
```

- CSS reset
- `:root` color and typography variables
- Base element styles for `body`, `button`, `input`, `textarea`, and similar elements

```text
src/app/App.css
```

- Minimal global utilities
- Currently keeps only `.eyebrow` and focus-visible styles

```text
*.module.css
```

- Page/component-owned styles
- Scoped class names
- Styles that can be deleted when the owning UI is deleted

## File Placement Rules

Pages:

```text
src/modules/home/pages/HomePage.tsx
src/modules/home/pages/HomePage.module.css
```

Components:

```text
src/modules/shell/components/AppHeader.tsx
src/modules/shell/components/AppHeader.module.css
```

Rules:

- Main styles for `Foo.tsx` belong in `Foo.module.css`.
- Do not target another component's internal DOM structure from outside.
- If a repeated UI pattern grows, extract a shared component and let it own the styles.

## CSS Modules Usage

```tsx
import styles from './AccountPage.module.css'

export function AccountPage() {
  return <section className={styles.page}>...</section>
}
```

Conditional classes:

```tsx
<span className={isActive ? `${styles.status} ${styles.active}` : styles.status}>
  Status
</span>
```

Referencing a global utility from a module:

```css
.hero p:not(:global(.eyebrow)) {
  margin: 0;
}
```

## Global CSS Allowlist

Allowed in global CSS:

- Reset
- CSS variables
- Base HTML element styles
- Accessibility-wide styles such as focus-visible
- Very small utilities intentionally shared across components

Not allowed in global CSS:

- Page layout
- Button variants
- Cards and panels
- Screen-specific grid/flex composition
- Component internals

## Class Naming

CSS Modules are scoped by file, so heavy prefixes are unnecessary.

Preferred:

```css
.page
.shell
.content
.panel
.primaryButton
.emptyState
```

Avoid:

```css
.new-blue-big-button
.tempBox
.style1
.commonPanelButOnlyForAccount
```

## Buttons and Shared UI

For now, each page/component owns the button styles it needs.

If repetition grows, move the pattern to a shared component:

```text
src/shared/ui/Button.tsx
src/shared/ui/Button.module.css
```

Extract when:

- The same style and meaning repeats in 3 or more places.
- Disabled/loading/icon states are needed across screens.
- A design change would require editing many files.

## Responsive Rules

- Keep media queries inside the module that owns the UI.
- Make sure text does not overflow buttons or cards.
- Use `min/max`, `aspect-ratio`, and grid tracks for fixed-format UI.
- Avoid font sizes that scale directly with viewport width.
- Scale the home hero title and supporting description together across notebook and mobile breakpoints.
- For Korean copy, keep `word-break: keep-all` in the owning module when needed to avoid awkward syllable-level wrapping.
- At 680px or below, the shared header has two rows: branding/menu trigger and primary navigation. Primary links remain visible and scroll horizontally only when needed.
- Mobile login and locale controls live in the menu on the right. Signed-in users get account/logout actions and role-appropriate administrator links directly in the menu. The panel overlays the page without changing chart height.
- Escape, outside clicks, focus leaving the menu, activating an item, or switching to desktop close the menu. Opening focuses its first control; Escape restores focus to the trigger.
- The brand tagline stays on one line using container-relative font sizing based on the space beside the logo. Above 680px, retain the existing header layout and authentication controls.

### Responsive workspace layout

- At the workspace's existing single-column breakpoint of 980px or below, place branding, the session icon, and new analysis in one row. Omit the separate title row to give the message stream more room; identify the current session by its selected state in the list. Above 980px, retain the existing left sidebar and title row.
- `WorkspaceSessionSidebar` owns responsive session presentation, dismissal, and focus restoration. The compact list opens in a modal panel and shares the existing selection, new-analysis, rename, and delete callbacks. Escape during renaming closes only the rename dialog.
- Keep the width condition in `useCompactWorkspace` aligned with the 980px rules in `Workspace.module.css`. Use `100dvh` for the layout height and let the message stream scroll within the remaining space.
- Compact search preferences use a circular gear control inside the composer and expand upward in a height-limited panel spanning the composer width. Outside presses and Escape dismiss it. Icon controls retain accessible names. The search-option guide is collapsible; search conditions and coverage policy remain unchanged.
- On compact screens, an empty new analysis starts at the beginning of the guidance. Returning to a session restores its saved position and expanded sections; first visits and explicit submissions move to the latest history. The stream uses `overflow-anchor: none` to avoid browser anchoring competing with timeline restoration.
- On compact screens, the session panel occupies 80% of the viewport width and the preference gear is 29px. Up to four preview charts form a horizontal scrolling list with part of the next card visible; remaining results keep the existing collapsible list.
- Compact user messages show the request label above a row with attachments on the left and filenames, request text, and date on the right. Image thumbnails are 117×98px and retain the existing enlarged preview on activation. Long filenames wrap, while requests without images use the full width. Desktop image sizes and result grids remain unchanged.
- At 680px or below, input-pattern graphs are 110px tall. Pair symbol/timeframe and asset class/instrument type in two columns, with confidence spanning the final row. Hide the repeated point count only when the header badge already displays it. Preserve long values through wrapping.

## Colors and Palette

Global color variables live in `src/index.css`.

When adding colors:

- Prefer existing variables first.
- Keep one-off colors inside the module.
- Promote repeated colors to `:root` variables.

## Refactor Checklist

- Did you avoid adding screen styles to `App.css`?
- Did you create a neighboring `*.module.css` file?
- Is any global class dependency intentional?
- Do build and lint pass?
- Could a small change accidentally affect another screen?

## Home landing styles

A yellow strip with black vertical gradient shadows above and below forms a recessed boundary between the hero and story. Shadows remain consistent across the full width. `HomeLandingStory.module.css` owns story styles. Recent charts use two desktop columns and one column at 760px or below, with larger labels in mobile SVGs. Section 3 body copy has a 900px maximum width and wraps naturally on smaller screens.

`ProductLandingSwitch.module.css` owns the switch above both public landings. `TradingJournalLandingPage.module.css` owns the public journal landing's hero and sections, while `JournalLandingIllustrations.module.css` owns the illustrative capital-flow chart and trade calendar. The two illustration cards stack below 750px. Green plus and red minus circles in the capital chart represent Futures wallet inflows and outflows; green and red calendar cells indicate profit and loss, with numeric trade counts inside each cell.

## Journal setup notices and primary button colors

Solid yellow buttons with a lower shadow are limited to the chart-search landing's final CTA and the journal landing's opening and closing CTAs, and the API registration Connect securely button. Working journal common buttons, periods, filters, pagination, tabs, and guide buttons retain their prior styling. Only connection actions use dedicated variants: a green `syncButton` (`#62d68a`) and red text for `disconnectButton`.

Journal filter inputs, selects, visibility controls, and action buttons use a consistent 44px height. The position filter grid fills the available width, aligning both edges with the cards below and giving its four fields equal widths. At 1080px and below, visibility controls occupy a separate row; at 760px and below, fields use two columns; at 480px and below, fields use one column. This avoids horizontal scrolling and clipped apply buttons.

`JournalMonthCalendar.module.css` owns the monthly seven-column table, daily win/loss counts, and per-asset net P&L. Profit cells are green, loss cells are red, and mixed assets use a neutral background. Small screens scroll only inside the table area.

The collapse/expand header uses a bottom divider and a dark blue background (`#102434`) to distinguish it from the list tabs. Vertical padding is 11px on desktop and 10px on mobile, retaining a minimum 44px click target.

The unregistered notice and API key setup guide text link are yellow. `historyCards:disabled` dims history with opacity and grayscale; a disabled fieldset and inert block interaction. `TradingJournalSetupGuidePage.module.css` owns the guide: web screenshots fill the card width, while app screenshots use three desktop columns and one column at 760px or below.

The capital-flow graphic displays four transfer circles with rectangular direction/amount callouts. `flowPlot` uses a 205px height and an internally scrolling SVG with a 650px minimum width below 750px. Inflow amounts remain green and outflow amounts remain red.

