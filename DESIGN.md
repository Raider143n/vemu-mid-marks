# Design Brief

## Direction

Institutional Trust — professional academic portal with clean data hierarchy, institutional blue primary, and Excel-like workflows for marks management at VEMU Institute of Technology.

## Tone

Professional minimalism: conservative, rule-based, refined. No decoration, maximum clarity for administrative workflows. Institutional blue conveys academic authority and reliability.

## Differentiation

Excel-native table interface with inline editing, alternating row colors for readability, tight data density, and role-aware sidebar navigation for seamless academic workflows.

## Color Palette

| Token      | OKLCH           | Role                          |
| ---------- | --------------- | ----------------------------- |
| background | 0.99 0.003 240  | Primary light surface         |
| foreground | 0.15 0.01 240   | Primary text color            |
| card       | 1.0 0 0         | Card surfaces, modals         |
| primary    | 0.42 0.14 240   | Institutional blue, CTAs      |
| accent     | 0.6 0.16 150    | Success, approval states      |
| muted      | 0.93 0.008 240  | Subtle backgrounds, rows      |
| border     | 0.88 0.008 240  | Table edges, input borders    |

## Typography

- Display: Space Grotesk — headings, modal titles, role labels (geometric, institutional confidence)
- Body: Figtree — table content, form labels, instructional text (clean, highly readable)
- Mono: JetBrains Mono — marks entry, question numbers, code-like precision
- Scale: hero `text-3xl font-bold tracking-tight`, h2 `text-2xl font-semibold`, label `text-xs font-semibold uppercase`, body `text-sm`

## Elevation & Depth

No shadows. Depth through layers: white card surfaces on light grey muted backgrounds. Table rows alternate muted/white for visual rhythm. Borders only where needed (input fields, table edges, header bottom).

## Structural Zones

| Zone    | Background              | Border                    | Notes                                  |
| ------- | ----------------------- | ------------------------- | -------------------------------------- |
| Header  | card (white)            | border-b (bottom border)  | Logo left, user menu right, institution name |
| Sidebar | sidebar (light grey)    | border-r (right border)   | Role-based nav sections, active highlight in primary blue |
| Content | background (light blue) | —                         | Alternating table row colors for readability |
| Footer  | background              | border-t (top border)     | Minimal: copyright, version, contact  |

## Spacing & Rhythm

Tight spacing for data density: `gap-0` on tables, `p-3` on cells, `mb-6` between sections. 8px/16px base grid. Section headers have `mb-4` separation. Form groups `mb-4`. Alternating row backgrounds every other table row via `.table-row-alt` utility.

## Component Patterns

- Buttons: sharp corners (rounded-sm), primary blue on white, secondary with border, no shadow, text-sm font-medium
- Tables: no outer shadow, row borders only, alternating white/muted backgrounds, compact cell padding (12px)
- Forms: bordered inputs with focus ring on primary blue, labels above, validation inline, no floating labels
- Badges: role indicators with background and text color matching role (HOD=blue, ClassTeacher=teal, SubjectTeacher=orange, Student=grey)

## Motion

- Entrance: none (instant load for academic workflows)
- Hover: button 50ms background fade (`.transition-smooth`), table row subtle muted highlight on hover
- Decorative: none (focus on content, not distraction)

## Constraints

- Light theme only (no dark mode)
- Minimal decoration: no gradients, no animations beyond hover
- Table-first interface: all role-based views centered on tabular data
- Accessibility: AA+ contrast on all text, high readability for long mark entry sessions

## Signature Detail

Alternating table row backgrounds with clean borders create native spreadsheet feel while maintaining institutional polish — marks management interface that feels familiar to academic staff workflows.
