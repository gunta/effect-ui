---
"@effect/ui": patch
---

Less work for each message and each render. Without a recorder attached, a render's start and end aren't logged; each step and update is built by a constructor, in one object; and the browser host's commit walks its open dialogs and popovers only when there are some. Clearing or replacing a list in an instance with no child components or mounts no longer visits each removed row, and removing an element row no longer collects its nodes first. View helpers set their fields in their constructors, without an extra function defining them first, a handler or attribute set on a builder no longer makes an object to read the builder's fields, and a class list given again is joined from a cache.
