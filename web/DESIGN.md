---
name: Jejak
description: KUR readiness and Excel-to-bank reconciliation for warung owners, in natural-dye flat colour.
colors:
  nila: "#1e2a4a"
  nila-soft: "#3a4a75"
  nila-tint: "#dfe2ec"
  nila-pale: "#c9cee0"
  soga: "#7a4a28"
  soga-deep: "#5a3418"
  merah: "#a8302a"
  merah-tint: "#f6dcd6"
  kunyit: "#8a5d00"
  kunyit-line: "#c38a1c"
  mori: "#f3ead6"
  mori-sunk: "#ebe0c7"
  paper: "#fffbf2"
  ink: "#2a1a0e"
  muted: "#65523f"
  line: "#dccdae"
typography:
  display:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
  caption:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
  poster:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(64px, 21.5vw, 96px)"
    fontWeight: 900
    lineHeight: 0.88
    letterSpacing: "-0.04em"
  poster-section:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(36px, 10vw, 56px)"
    fontWeight: 900
    lineHeight: 0.95
    letterSpacing: "-0.035em"
  poster-answer:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(28px, 8vw, 44px)"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.03em"
  index-statement:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.015em"
rounded:
  mark: "4px"
  sm: "6px"
  md: "10px"
  pill: "999px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "48px"
components:
  button-primary:
    backgroundColor: "{colors.nila}"
    textColor: "{colors.mori}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.nila-soft}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.nila}"
    rounded: "{rounded.sm}"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.nila-tint}"
  button-quiet:
    backgroundColor: "{colors.mori-sunk}"
    textColor: "{colors.nila}"
    rounded: "{rounded.sm}"
    height: "48px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "12px"
    height: "48px"
  choice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  choice-on:
    backgroundColor: "{colors.nila}"
    textColor: "{colors.mori}"
  step-tab-current:
    backgroundColor: "{colors.mori}"
    textColor: "{colors.nila}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
  day-cell-cocok:
    backgroundColor: "{colors.soga}"
    textColor: "{colors.mori}"
    rounded: "{rounded.sm}"
  day-cell-dijelaskan:
    backgroundColor: "{colors.nila-tint}"
    textColor: "{colors.nila}"
    rounded: "{rounded.sm}"
  day-cell-open:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.sm}"
  source-chip:
    backgroundColor: "{colors.mori}"
    textColor: "{colors.soga-deep}"
    typography: "{typography.caption}"
    rounded: "{rounded.mark}"
    padding: "4px 8px"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "16px"
  next-step:
    backgroundColor: "{colors.nila}"
    textColor: "{colors.mori}"
    rounded: "{rounded.md}"
    padding: "24px 16px"
  index-row:
    backgroundColor: "transparent"
    textColor: "{colors.nila}"
    typography: "{typography.index-statement}"
    height: "88px"
  index-row-hover:
    backgroundColor: "{colors.nila-tint}"
  index-row-on:
    backgroundColor: "{colors.nila}"
    textColor: "{colors.mori}"
  iya-pill:
    backgroundColor: "transparent"
    textColor: "{colors.nila}"
    rounded: "{rounded.pill}"
    height: "48px"
    width: "88px"
  iya-pill-on:
    backgroundColor: "{colors.mori}"
    textColor: "{colors.nila}"
  cta-bar:
    backgroundColor: "{colors.nila}"
    textColor: "{colors.nila-pale}"
    padding: "16px 20px 24px"
  button-cta:
    backgroundColor: "{colors.mori}"
    textColor: "{colors.nila}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "56px"
  contoh-tag:
    backgroundColor: "{colors.nila}"
    textColor: "{colors.mori}"
    typography: "{typography.caption}"
    rounded: "{rounded.mark}"
    padding: "4px 8px"
---

# Design System: Jejak

## Overview

**Creative North Star: "Colour Taking Hold"**

Jejak is a working tool for warung owners on low-end Android phones, written in informal Bahasa Indonesia ("kamu"). The system reads like cloth dyed in stages: a cream mori ground, an indigo (nila) shell that holds the app, and soga brown that only appears where the bank has confirmed something. Verification is shown as colour taking hold. A confirmed day is a solid fill. A day that isn't confirmed stays as an open outline until the owner fixes or explains it.

Everything is flat. The natural-dye colours are used only as plain fills and strokes. There is no textile pattern, motif or texture anywhere: the user rejected batik ornament outright, so the dye heritage lives in the colour alone. The density suits an Operate tool: one leading number per screen, a single 640px column, 48px touch targets, and tabular figures on every rupiah.

Trust comes from showing sources. Every number points back to where it came from (an Excel cell or a bank statement line), and the owner makes every decision. The interface never suggests the bank has approved anything.

The landing page at / is the one Persuade surface, and it shows the same world at poster scale. It uses mori ground, nila type at weight 900, full-bleed rows between 1.5px nila rules, and a tapped row that floods solid nila. The page asks before it sells. The owner confirms three numbered statements, and the sticky nila bar answers them. The density rules for Operate screens do not apply there. Everything else does: flat surfaces, no batik, merah only as text, and soga only on the demo's bank-confirmed days.

**Key Characteristics:**
- Mori cream ground, nila shell and primary actions, soga reserved for bank-confirmed states.
- Status is carried by fill versus outline, never by colour alone.
- One 44px soga lead number per screen. Rupiah figures always tabular.
- Source chips under every figure. Flat surfaces, bordered rather than shadowed.
- Informal Bahasa ("kamu"), sentence case, no uppercase labels.
- The landing at / is the sanctioned poster-scale exception: 900-weight type, ruled index rows, a sticky nila CTA bar.
- No raster assets ship. The only image-like elements are a 20px hand-drawn line icon set and the favicon, so there is no image provenance to record.

## Colors

A natural-dye palette in flat fills: indigo, soga brown, madder red and turmeric on undyed cream.

### Primary
- **Nila Indigo** (nila): the app shell header, primary buttons, the selected Choice pill, focus rings, links, the plan's next-step block, and text selection. It belongs to the owner's actions and the app's frame, never to a status.
- **Nila Soft** (nila-soft): hover state for primary buttons and Choice borders.
- **Nila Tint** (nila-tint): the "owner explained" state (day cells, legend mark, resolved note), the ghost-button hover, the input focus halo, and the landing index-row hover.
- **Nila Pale** (nila-pale): secondary text on nila only. Used for the shell's business name, inactive step tabs and language buttons, the landing CTA bar's nudge line, the closing block's lede, and the index numbers on a tapped row. It is never used on mori or paper.

### Secondary
- **Soga Brown** (soga): the bank-confirmed fill (cocok day cells, lulus gate marks, the "siap" verdict) and the lead number. Bullet markers use it too.
- **Soga Deep** (soga-deep): text on source chips.

### Tertiary (status strokes)
- **Merah Madder** (merah): a solid 2.5px outline for selisih days and blocked gates, the "belum siap" verdict border, urgent plan steps, and error text. Red is always an outline or text, never a fill area.
- **Merah Tint** (merah-tint): defined on :root but not currently used by any screen. Leave it in reserve.
- **Kunyit Turmeric** (kunyit): text for "perlu dicek" and "hati-hati" states.
- **Kunyit Line** (kunyit-line): the 2px dashed outline for "perlu dicek" cells and "hati" marks.

### Neutral
- **Mori Cream** (mori): the page ground, the background of amount tiles and source chips, and text on indigo or soga.
- **Mori Sunk** (mori-sunk): quiet buttons, the note callout, and plan step-number discs.
- **Paper** (paper): cards, inputs, Choice pills, and the inside of outlined status cells.
- **Ink** (ink): body text. Also the 1.5px rule under table headers and the print checklist boxes.
- **Muted** (muted): secondary copy, captions, day-of-week labels, and the context line beside the lead number.
- **Line** (line): 1–1.5px borders, dividers, the faint outline of "belum bisa dicek" cells, and the dashed empty-state border.

### Named Rules
**The Earned Fill Rule.** Solid soga means the bank confirms it. Nothing else may be filled soga. Anything not yet confirmed is an outline: solid merah = selisih, dashed kunyit = perlu dicek, faint line = belum bisa dicek. A nila-tint fill (with a check icon in the cell) means the owner explained it.

**The Nila Is Action Rule.** Indigo frames the app and marks what the owner can do. It never stands for a verification state, so a button can never be mistaken for a status.

## Typography

**Display Font:** Figtree (via next/font, with system-ui, sans-serif)
**Body Font:** Figtree (the same family across every role)

**Character:** A single friendly geometric grotesque, used heavy (800) for numbers and headings and regular for reading. It feels approachable without being playful, and it is far from the look of a bank or a pinjol app.

### Hierarchy
- **Display** (800, 44px, 1.05, -0.02em): the lead number only, in soga (or merah on Cek when something is blocked). It sits on the baseline next to a 600-weight muted context phrase. One per screen.
- **Headline** (800, 24px, 1.2, -0.01em): the screen title and verdict headings. Text is balanced.
- **Title** (800, 18px): section headings, the day-detail date, the next-step heading, and amount figures.
- **Body** (400, 15px, 1.5): reading text, capped at 60–62ch. Inputs use 16px so phones don't zoom on focus.
- **Label** (700, 13px): step tabs, gate state words, the month name, and `.small` captions (in muted at 400).
- **Caption** (700, 12px): source chips, amount and total labels, table headers.

The plan screen's next-step date runs at 34px/800. It is the one sanctioned exception in the app, because a date at scale is that screen's lead figure.

**Poster tier (landing only).** These roles appear on the / landing and nowhere else:
- **Poster** (900, clamp(64px, 21.5vw, 96px), 0.88, -0.04em): the hero question "Ini kamu, kan?". One per page.
- **Poster Section** (900, clamp(36px, 10vw, 56px), 0.95, -0.035em): landing section headings.
- **Poster Close** (900, 44px, 1, -0.03em): the closing "Siap cek?" heading on its nila block. The "6 bulan" wait figure also uses 44px/900, in merah text.
- **Poster Answer** (900, clamp(28px, 8vw, 44px), 1, -0.03em): the CTA bar's line once all three rows are answered ("Jejak dibuat untuk kamu."), in mori.
- **Index Statement** (800, 20px, 1.15, -0.015em): the statement in each ruled row and the step headings. The 01/02/03 index next to it is 13px/800 in muted.
- The wordmark on the landing's own top bar is 24px/900.

### Named Rules
**The Tabular Rupiah Rule.** `font-variant-numeric: tabular-nums` is set on the body, so every figure lines up. Never turn it off.

**The One Number Rule.** Each screen leads with at most one display-size figure. Everything else steps down to title size or smaller.

**The Poster Exception Rule.** The One Number Rule and the 44px display cap govern the app's Operate screens. The landing at / is the only sanctioned exception, and its 900-weight poster tier stays there. No app screen uses weight 900 or type above 44px.

## Layout

The layout is one column, mobile-first, with a 640px maximum centred under a sticky indigo shell. Page padding is 24px on top, 16px at the sides and 48px at the bottom. Spacing uses a 4px-based scale (s1–s7). Sections are separated by 32px (s6), button rows by 24px (s5), fields by 16px (s4), and items within a group by 8px (s2). Lists (gates, plan steps, questions, checklists, tables) are divided by 1px line rules rather than spaced cards.

The month grid has 7 equal columns, a 5px gap, square cells, and a 480px maximum width. Every month uses the same scale. The legend sits under the grid. The day-detail card follows below it.

Button rows wrap, and each button flexes from a 160px basis, so two buttons share a row at 360px and stack only when their labels require it.

There is one breakpoint, at 480px. Below it, the step-tab strip scrolls horizontally with a 28px fade mask on the right edge, and the current tab scrolls into view. At 480px and wider the mask is removed.

The landing at / breaks out of the 640px column. Its rows and rules run full-bleed, and text is inset by an edge gutter of max(20px, (100vw − 1040px) / 2), so content holds a 1040px measure on wide screens. Section tops are 48px apart. At 900px and wider, the hero splits into two columns: the question, lede and warning sit on the left, and the ruled rows on the right. The CTA bar spans both columns, with the line and the button on one row. The landing renders without the app shell. The app's home is /kenalan, which is where the CTA leads.

Print (A4, 14mm margins) hides the shell and anything marked no-print, sets the ground to white at 11pt, and keeps table rows, panels and totals unbroken across pages.

## Elevation & Depth

The system is flat, and borders do the structural work. Cards, panels and inputs sit on a 1.5px line border with no shadow. Depth appears in exactly two places, and both are state responses:

- **Selected day lift**: a 3px mori gap ring, then a 2.5px nila ring, plus a soft indigo drop shadow (0 6px 14px -6px at 50% nila), and a 2px upward shift.
- **Input focus halo**: a 3px nila-tint spread.

No glass, no gradients (the only gradient is the step-strip fade mask), and no decorative shadows.

**The Flat At Rest Rule.** Surfaces never cast shadows at rest. A shadow only means "this is the one you picked."

## Shapes

Corners are gently rounded. 6px (sm) is used for buttons, inputs, day cells, amount tiles and the upper corners of step tabs. 10px (md) is used for cards, panels, the verdict, the next-step block and the empty state. 4px is used for status marks and source chips. Choice controls are full pills (999px), and plan step numbers are circles. Borders are 1.5px on interactive and container edges and 1px for list dividers. Status strokes are heavier: 2.5px solid merah and 2px dashed kunyit.

The landing keeps the same shapes at a larger scale. The Iya buttons are full pills, the CTA button has 6px corners, and the contoh tag has 4px corners. The landing's ruled rows have no corners at all, since they are full-bleed bands between 1.5px nila rules.

The current step tab is cut into the cream: it takes the page's mori colour and has only its top corners rounded, so it reads as part of the page beneath it.

## Components

### Buttons
Large, plain and direct.
- **Shape:** gently rounded (6px), at least 48px tall, 16px side padding, 700 weight, with an optional 20px leading icon and an 8px gap.
- **Primary:** mori text on nila. Hover lightens to nila-soft. On press, it scales to 0.98. When disabled, it turns greyed indigo with a not-allowed cursor.
- **Ghost:** nila text with a 1.5px nila inset ring on a transparent background. Hover fills nila-tint. Used for the second choice in a pair ("Jelaskan", "Impor ulang").
- **Quiet:** nila text on mori-sunk. Used for cancel actions and file pickers.
- **File picker:** a quiet button with a transparent native input layered over it. The labels are in Bahasa (for example "Pilih file").

### Choice (radio pills)
Native radios wrapped in pill labels, at least 44px tall, with 1.5px line borders on paper. Hover changes the border to nila-soft. When selected, the pill fills solid nila with mori text. Keyboard focus draws a 3px nila ring around the whole pill.

### Inputs / Fields
- **Style:** paper fill, a 1.5px line border, 6px radius, at least 48px tall (textareas 88px), and 16px text.
- **Focus:** the border turns nila and gains a 3px nila-tint halo. Hover darkens the border slightly.
- **Field label:** a 700-weight label above the input, with a muted 13px hint below it.
- **Error:** 600-weight merah text below the field.

### Cards / Containers
- **Day detail, panel, verdict:** paper fill, a 1.5px line border, 10px radius, 16px padding. The day card rises in over 0.35s.
- **Verdict variants:** siap is filled soga (the bank-backed state). belum siap has a 2.5px merah border.
- **Amount and total tiles:** mori or paper fill, 6px radius, a 12px caption label above an 18px figure.
- **Note:** a mori-sunk band with a nila info or alert icon and 13px text.
- **Empty state:** a 1.5px dashed line border with 10px corners.

### Navigation (shell)
The sticky nila header holds the "Jejak" wordmark (800, 22px, mori; links to /kenalan), the business name (600, 13px, nila-pale, truncated) and the ID/EN toggle. Under them sits the **journey**, which replaced the old tab row because tabs read as peer pages, not an ordered route:
- **Route:** six 28px numbered circles on one 2px connecting line, with a short name under each (11px/700: Kenalan, Cek, Rencana, Impor, Cocokkan, Paket; About to Pack in English). Every node is a link to its step. The number always stays. The current node is mori, 1.15x, with a soft halo, and its name is mori/900. Done nodes are nila-pale with a small soga check badge. A node that needs the owner has a kunyit ring and a "!" badge. Untouched nodes are outlined in nila-soft, and the line into a node brightens to nila-pale once that node has a status. `aria-current="step"` marks the current one. State classes are prefixed `st-` so app-wide classes like `.todo` cannot leak in.
- **Where line:** under a hairline, "Langkah 2 dari 6 · Cek kesiapan" on the left and a "Semua langkah" text link on the right that opens the step list.
- **Alignment:** the wordmark row, the route and the where line sit in the page's text column (640px minus the page's 16px sides), so the header and every page card share one left and right edge.
- **Step list:** a native `<dialog>` bottom sheet, "Perjalanan kamu", that opens with focus on the current step. A numbered vertical list is joined by a line. Each row shows the number or a check, the step name, a one-line live status (for example "6 syarat menghalangi" or "27/31 hari cocok") and a short tag: Selesai (soga text), Perlu dicek (kunyit outline), Belum siap (merah outline), or Sedang dibuka (nila fill) on the current row. Statuses are in words, linked to each row by `aria-describedby`.
- **Next step:** each step page except the last ends with a quiet link row, "Langkah berikutnya" over "3. Rencana →", above a 1px line. It is deliberately not pinned to the screen, so it never competes with the page's own primary action or the Tanya button.

### Day Cell and Month Grid (signature)
Each cell is a square button showing the day number at 13px/800, top-left. Its state follows the Earned Fill Rule: cocok is a solid soga fill with mori text. Selisih is a 2.5px inset merah ring on paper, with a small flag count when there is more than one flag. Perlu dicek is a 2px dashed kunyit outline on paper. Belum bisa dicek is a 1.5px line ring on a transparent fill. Dijelaskan is a nila-tint fill with nila text and a 14px check icon. Days with no records are faded and inert. The background colour transitions over 0.4s on the ease-out curve, so a resolved day visibly takes colour. Pressing a cell scales it to 0.94. Each cell's accessible name includes its date and state in words.

### Status Mark and Legend
Marks are 18px squares (14px in the legend) with 4px corners that repeat the cell vocabulary: soga fill; dashed kunyit; solid merah; a 1.5px darker tan outline for menunggu (deliberately stronger than the cell's outline so it shows up at legend size); and a nila-tint fill. Gate rows pair a mark with a 700-weight state word in the matching colour.

### Source Chip (signature)
A small mori tag with soga-deep 12px/700 text, a 14px file or bank icon, 4px×8px padding and 4px corners. It names exactly where a figure came from: "Penjualan Harian C13" or "Mutasi baris 13". Chips wrap in a row with 8px gaps. When a flag cites more than four cells, a "+N sel lagi" chip summarises the rest.

### Flag
A flag sits inside the day card above a 1px divider. Its 15px/800 heading is merah for selisih, kunyit for cek, and nila (with a check icon) once resolved. Below the heading come the detail text, source chips, the question for the owner in 600 weight, and a primary/ghost button pair. A resolved flag shows a nila-tint note recording the owner's words and the time, with a link-style "Batalkan".

### Next Step (plan)
A nila block with 10px corners. It leads with a 34px date and then shows the gate and advice. The remaining steps follow as a ruled list with 28px numbered discs (mori-sunk; merah for urgent steps) and a nila 13px date line.

### Index Row (landing signature)
The landing's three statements are a list between 1.5px nila rules. Each row is a full-bleed button at least 88px tall, laid out as a 40px index column, the statement, and the Iya pill. The index (01, 02, 03) is 13px/800 in muted, aligned to the top. The Iya pill is 48px tall and at least 88px wide, with a 1.5px currentColor border and 16px/800 text. Tapping a row toggles aria-pressed. A pressed row floods solid nila with mori text and its index turns nila-pale. Its pill turns mori with nila text and gains an 18px check icon. Hover fills nila-tint, but only on hover-capable devices, so a phone tap never leaves a stuck tint. Colours change over 0.3s on the ease-out curve. Focus is drawn as an inset ring (-5px offset), in mori on a pressed row. Taps only steer the copy. They are never saved and never block the way in.

The landing's three steps reuse the index layout (40px muted index, 20px/800 heading) without rules, and its promises are a plain list. Below the hero, sections and list items are separated by space alone, never by lines. The rules belong only to the three tap rows, where they separate tap targets. Statements are the owner's pains, each leading to one Jejak output. A tapped row reveals an answer line under it (mori on nila, 600, the `answer` motion) naming what Jejak gives for that pain. Below the hero, the landing reuses the app's own components as labelled demos (a nila "Contoh" tag above each): the plan's Next Step block and a day card with flag, source chips and suggestion. The day card's "Terapkan" is the landing's second interaction: day 10 takes colour over 0.4s and the count steps 27/31 → 28/31; nothing is saved. A "without / with Jejak" list sells time saved using only figures the product states. English copy says "loan", never "KUR".

### CTA Bar (landing)
A nila bar pinned to the bottom of the viewport while the hero is on screen. It leaves with the hero. It has 16px padding on top and 24px plus the safe-area inset at the bottom. A 13px/600 nila-pale line nudges the owner ("Dua lagi, lalu kita mulai."), and it is announced politely to screen readers. Below it sits the mori button: 56px tall, 6px corners, 18px/800 nila text, an arrow icon pushed to the right edge, a 520px maximum width, and a 0.98 press scale. When all three rows are answered, the line becomes the poster answer in mori and plays the landing's one authored motion, `answer`. It rises from 10px below, scales up from 0.96 and sharpens from a 3px blur over 0.6s ease-out. Reduced motion removes it. The closing "Siap cek?" block repeats the button on a full-bleed nila band.

### Contoh Tag
A nila label with mori 12px/700 text, 4px×8px padding and 4px corners. It sits above any synthetic demo ("Contoh · Warung Bu Rina, Oktober 2026") so a sample is never mistaken for the owner's own data. The landing's demo month reuses the real day cells, made inert (no pointer, no press scale).

### Icons
A 20px line set with a 1.75 stroke and round caps and joins, drawn inline in currentColor (check, alert, clock, file, bank, arrow, print, upload, info). Icons are decorative unless they carry a label.

## Do's and Don'ts

### Do:
- **Do** fill soga only where the bank confirms, and show every other status as an outline (merah solid, kunyit dashed, faint line) or the nila-tint "explained" fill.
- **Do** put a source chip (Excel sheet and cell, or statement line) beside every number the owner is asked to trust.
- **Do** lead each screen with at most one 44px figure, paired with a muted phrase on the same baseline.
- **Do** write in informal Bahasa ("kamu"), in sentence case, and phrase outcomes as the owner's decision.
- **Do** keep touch targets at least 44px (48px for buttons and inputs) and inputs at 16px text.
- **Do** carry state in words as well as shape: in accessible names, in the legend, and in gate state labels.
- **Do** label every synthetic demo with a contoh tag placed above it.
- **Do** use nila-pale for secondary text on nila, and never a raw hex.
- **Do** limit hover tints to hover-capable devices (`@media (hover: hover)`) on rows that change state when tapped.

### Don't:
- **Don't** add any batik pattern, motif, texture or ornament. The natural-dye colours appear as flat fills only.
- **Don't** use green/red status chips or a white fintech card list. Status is fill versus outline in the natural-dye palette.
- **Don't** fill an area with merah. Red is an outline or text.
- **Don't** add shadows to surfaces at rest, or add gradients or glass.
- **Don't** use wording or colour that implies the bank has approved the loan.
- **Don't** add uppercase eyebrow or kicker labels above titles.
- **Don't** bring the poster tier (weight 900, type above 44px) into the app's Operate screens. It belongs to the landing at / only.

### Landing middle (extended palette)
The landing's middle sections step outside the app's Operate rules on purpose, with the user's approval, to sell harder:
- **Why band:** a full-bleed deep nila (#121a30) band with "6 bulan" as a poster number up to 240px in soft merah (#ef7a68). Two month tracks follow: a red-filled "Ditolak" month then outlined waiting months, against "Cek & bereskan" then a soga "Ajukan" and free months. The tracks wrap 4 + 3 below 600px.
- **Save panels:** a sunk-cream "Tanpa Jejak" panel (merah x marks, struck-through text) beside an indigo "Dengan Jejak" panel (soga check discs, 19px/800). Both have 16px corners.
- **Cara kerjanya:** four chapters on one dashed soga-light trail with 48px numbered discs, the last disc in soga. Each chapter pairs text with a cream 16px-radius frame holding a labelled demo: requirement marks, the plan block, the grid and day card with Terapkan, and a white evidence-pack sheet tilted -1.2deg with a soft shadow and a soga stamp.
- **Promise rows:** "Yang perlu kamu tahu" uses the hero's idiom: full-bleed rows between 1.5px nila rules, a 24px nila line icon, a 20px/800 title and one line of detail (three columns on desktop).
- **One entrance:** the month tracks fill in once when the why band scrolls into view (opacity plus a 6px rise, 0.5s ease-out, 90ms stagger; the "Dengan Jejak" track starts 0.5s later with its free months lighting up together). Cells render visible by default; JS arms the start state only while the band is off-screen, and reduced motion never arms it.
These exceptions apply to the landing only; app screens keep every rule above.

### Cek journey
Check is one page with the questions always on top and the result underneath. The questions sit in a paper card (1.5px line border, 10px radius) and are grouped into four steps: Riwayat kredit, Pinjaman berjalan, Legalitas, Dokumen & jaminan. Each step shows 2–3 questions with their inline follow-ups. All four steps share one grid cell, so the card keeps the height of the tallest step (usually Riwayat kredit) and Kembali/Lanjut never move between steps; hidden steps are inert. A "Langkah 2 dari 4" header sits over a 4-segment nila step bar (the same segment style as the blocker slideshow; segments jump to a step). "Kembali" (quiet) and "Lanjut" (primary) close the card, and on the last step the primary is "Lihat hasil", which scrolls to and focuses the result. The result, under a "Hasil kamu" heading, updates live as answers change. #nib opens step 3 on the NIB question.

### Cek results (Hasil per syarat)
Results tell a story in three groups, always blocking, then caution, then pass, and an empty group is hidden:
- **Scoreboard:** three count tiles that jump to their group. The blocking tile is the widest and is **solid merah**. This is a named exception to "Don't fill an area with merah", approved because it is the loudest signal on the screen. The caution tile is a dashed kunyit outline on paper; the pass tile is solid soga.
- **Bereskan dulu (blocking):** a slideshow, one blocker at a time. A "2 dari 6" counter and a segmented merah step bar (seen, current, upcoming; each segment jumps to its blocker) keep the owner oriented. "Sebelumnya" (quiet) and "Berikutnya" (primary) arrows sit below; the last slide's primary becomes "Lihat rencana". Swipe and Left/Right keys also move it. Each slide is a paper card with a 2.5px merah outline and numbered merah disc, an 18px/900 title, the reason, a nila-tint "Cara membereskan" box, and a merah date line ("Paling cepat lolos {date}" or "Bisa mulai hari ini") plus "Dasar aturan". A single blocker shows just the card.
- **Perhatikan (caution):** a horizontal snap rail of kunyit-dashed cards (82% wide on phones, two per row from 560px) with a mori-sunk "Saran" box.
- **Sudah lolos (pass):** pill chips with a soga mark that expand to the reason and rule source.

### Plan (Rencana)
Plan answers "when can I apply, and what do I do next", one step at a time:
- **Band:** a nila band opens the page. Eyebrow "Paling cepat bisa ajukan", then the date at 34px/800 (or "Belum bisa diperkirakan" plus which blockers it waits on), the estimate caveat, then an 8px mori progress bar ("12 tugas lagi · 4 dari 16 selesai · 3 dari 11 syarat lolos", the last a link to Cek).
- **Phase track:** the timeline as one horizontal track inside the band: This week · Within a month · each later month · No date yet · a mori diamond "Ajukan KUR" with the apply date. Each stop is a 28px ring that fills mori as that phase's to-dos are ticked and turns solid soga with a check when all are done. The stop holding the current card has a halo. Tapping a stop moves the carousel to its first step. Names may wrap to two lines; dates and step counts sit on their own lines so five stops fit at 360px. "Tambah ke kalender" (mori button on nila) closes the band.
- **Kerjakan satu per satu:** the Cek slideshow pattern (counter, tappable segments, Sebelumnya/Berikutnya, swipe, arrow keys). Segments are merah outline for blockers and kunyit for cautions, solid soga once all their to-dos are ticked. Every card is as tall as the tallest, so the arrows never move; off-screen cards are inert. A card has its numbered disc, a Menghalangi (solid merah) or Perhatikan (kunyit outline) pill, its phase, title, reason, checklist, action link, and a foot with the date line and "x dari y selesai". When every to-do is ticked the card outline and disc turn soga, a rotated soga "Selesai ✓" stamp lands (250ms), and the primary becomes "Lanjut ke langkah berikutnya", jumping to the next unfinished step. The page opens on the first unfinished step.
- **Sebelum ke bank:** ruled `<details>` rows ("Sebelum petugas datang" with a live 0/2 pill that turns soga when done; "Kalau tetap ditolak?"), then the always-visible SLIK note. Motion is 150–250ms ease-out and off under reduced motion.

### Import (Impor)
Import is two file slots and a plain-language summary:
- **Slots:** two equal paper cards (side by side from 560px with a muted "+" between, stacked on phones). The native file input covers the whole slot, so tapping anywhere or dragging a file in both work. States: empty (2px dashed line border, nila-tint icon disc, "Pilih file" pill), picked (solid nila border, file name), read (solid soga border, soga ✓ disc, imported file name, underlined "Ganti"), error (merah border and disc; the message sits under the slots). Hover and focus lift the slot 2px and solidify the border. While reading, a slim nila bar runs along each slot's bottom edge.
- **Reading starts by itself** once both sides have a file. Replacing one file re-reads it with the other file already imported. There is no "Baca file" button.
- **Samples** are one quiet line of text links.
- **Yang kami baca:** a paper card that gets focus when a read finishes. The period (first–last sales date) at 34px/800 nila, total sales and days, then ruled check rows with a 22px mark: soga ✓ (fine), kunyit-ringed ! (look at it, with cell refs), merah ✕ (blocks matching). The full-width primary "Benar, cocokkan sekarang" lives inside the card; when something blocks, it is disabled with the reason underneath.
- The column-mapping tables and the set-aside transactions sit below in collapsed ruled rows (the Plan "Sebelum ke bank" style).

### Pack (Paket bukti)
Pack serves the owner on screen and the bank officer on paper:
- **Readiness band:** the Plan nila band. Eyebrow "Siap dibawa ke bank?", then "Siap dicetak" or "Hampir. N hal lagi" at 34px/800, then check rows (Import's `.read-checks` on nila): soga ✓ for what's fine, kunyit-ringed ! for gaps (unexplained differences, missing business name, no supplier/buyer, sample data), each with a mori link to the step that fixes it. "Cetak atau simpan PDF" (mori on nila) closes the band; printing is never blocked.
- **Paper preview:** under "Pratinjau: yang dibaca petugas", the pack sits on a white sheet (1px line, 4px radius, soft warm shadow, folded top-right corner) so it reads as a document, not app UI. A rotated merah "CONTOH" stamp marks sample data. On screen it is clipped to 640px with a white fade and a centred quiet "Lihat seluruh paket ▾" toggle. In print the sheet, stamp, fade, band and checklists disappear and the article prints in full, unchanged.
- **Bawa ke bank:** the documents and officer-visit lists as Plan-style ruled `<details>` rows with tickable items (stored in `done` as `pack-doc:n` / `pack-visit:n`) and a live x/y pill that turns soga when complete.

### Import: book photos
A two-option `.choice` switch ("Rekap Excel" | "Foto buku catatan") sits above the slots; Excel is unchanged. In photo mode the first slot takes up to 5 photos (camera or gallery). Choosing photos shows a paper panel with thumbnails, one plain sentence saying the photos go to Claude (Anthropic) and aren't kept, and the primary "Kirim untuk dibaca": nothing is sent before it. While reading, the slot says "Membaca foto 2 dari 3…" with the slot bar.
The review ("Periksa hasil bacaan") puts the photo (tap to enlarge; sticky on wide screens) beside editable tables: Penjualan harian (Tanggal | Tunai | QRIS) and Pengeluaran (Tanggal | Keterangan | Jumlah). Rows the reader is unsure of are tinted kunyit with the reason and an "Sudah benar" link; editing a cell also clears it. Photo tabs carry a kunyit "!" while they hold unsure rows. "Benar, pakai ini" stays disabled until none are left. Sample links ("cocok semua" / "ada selisih") load the bundled November recap without calling the API.
