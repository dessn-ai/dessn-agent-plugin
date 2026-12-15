---
name: dessn-design-system
description: The product's own design system as a reference page - colours as the theme groups them, type, spacing and radius, key components, icons, with real values. For "show", "document" or "lay out our design system" with no change proposed; a change or a review is dessn-audit.
---

# A design system page

A reference page of the values the product's code really uses, named as the code names them: no verdict and no rebuilt UI kit. From afar it reads as five sections; up close each swatch and style carries its name and value.

- **Colour**: the theme's own groups in its order, each token a swatch with name and value; light and dark side by side when the theme has modes.
- **Type**: the font families and weights in use, then each text style set in its real font and size, with name, size, weight and line height.
- **Spacing and radius**: the scale's steps drawn at their real lengths with their names.
- **Components**: the handful the pages lean on (button, input, card, navigation, dialog) as real frames of the app, with the component names in the caption.
- **Icons**: the icon sets in use and a few of the most used icons.

The values are already indexed: `project.designSystem({ kind: 'tokens' })` and a frame's design graph answer them, so there is no need to read theme files. Keep what the program returns to the rows the board draws.

Lay the sections out top to bottom under one title, each with a head, and count what is left out ("and 24 more steps"). Look at the whole board once and fix any blank or overlapping plate. A change or a review of the system is **dessn-audit**.
