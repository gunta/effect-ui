---
"@effect/ui": patch
---

Faster lists in `BrowserHost`. Rows of one shape are built by copying the first row's nodes and writing only the attributes and text that differ, and a copied row makes its records below the root on its first patch, so a long list keeps a few objects per row. A row whose nodes something other than the runtime changed is built again when it's patched.
