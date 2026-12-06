---
"@effect/ui": patch
---

Faster server rendering and hydration. A Model, or props, that encode or decode at once, as most do, are read without starting a fiber. The server writes a `class` attribute, and the browser host sets one, without looking its name up. Hydration reads the names of an element's attributes only when the element has one the view doesn't want.
