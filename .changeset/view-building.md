---
"@effect/ui": patch
---

Views build faster and keep fewer objects. Elements that hold only a class share one attribute record per class, an empty element with only shared attributes is one node for every row, a builder keeps its seldom-set fields (`eventOptions`, `refKey`, `mount`, `owned`, `hooks`, `removals`) in one record its copies share, and `h.lazy` drops the entries of replaced rows once they are as many as the ones in use, not on every render.

A builder a chain call of a library class returned is copied without counting its fields, so a field added to it afterwards under a string key isn't kept by the next chain call. One added to a builder made with `new`, or to one of your own builder class, still is.

`h.id` and `p.id` keep the escaped path of each instance they were asked for, so an id costs its name and key only.
