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
src/App.css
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
src/pages/home/HomePage.tsx
src/pages/home/HomePage.module.css
```

Components:

```text
src/components/AppHeader.tsx
src/components/AppHeader.module.css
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
src/components/Button.tsx
src/components/Button.module.css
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
