/**
 * How the kernel renders a template on a host that copies nodes: from a copy
 * of the nodes the host built for the template's first element, with its
 * slots written, and patched by slot. `Html.template` gives a template these
 * operations, so an app that makes no template doesn't ship them.
 *
 * @internal
 */
import * as View from "../View.ts"
import {
  create,
  type Host,
  type Instance,
  patchKids,
  Rec,
  restore,
  unmade
} from "./kernel.ts"

const textOf = (value: unknown): string =>
  typeof value === "string"
    ? value
    : value === undefined || value === null || value === false
    ? ""
    : String(value)

// Writes an attribute slot that held `was` and now holds `value`.
const writeAttr = (
  host: Host,
  hole: View.TemplateHole,
  node: unknown,
  value: unknown,
  was: unknown
): void => {
  const to = value === undefined || value === null || value === false
    ? undefined
    : String(value)
  const from = was === undefined || was === null || was === false
    ? undefined
    : String(was)
  host.setAttr(node, hole.name, to, from)
}

const pointNode = (
  root: unknown,
  points: Array<unknown>,
  point: number
): unknown => point < 0 ? root : points[point]

// Returns the host's blank copy for `def` in `inst.tree`, building it and
// registering its events once per tree.
const copyOf = (inst: Instance, def: View.TemplateDef): unknown => {
  const tree = inst.tree
  let copy = tree.lastTemplate === def
    ? tree.lastCopy
    : (tree.copies ??= new WeakMap()).get(def)
  if (copy === undefined) {
    const host = tree.host
    tree.copies!.set(def, copy = create(inst, def.blank).node)
    const handled = def.handled
    if (handled.length > 0) {
      host.templateDepth?.(def.depth)
      for (let index = 0; index < handled.length; index++) {
        host.setEvents(
          copy,
          new Rec(handled[index]!.target as never, copy, undefined, inst),
          false
        )
      }
    }
  }
  tree.lastTemplate = def
  tree.lastCopy = copy
  return copy
}

// A template's element, built from a copy of the nodes the host built for
// it, with its slots written.
const createTemplate = (inst: Instance, view: View.TemplateNode): Rec => {
  const host = inst.tree.host
  const def = view["~t"]
  const copy = copyOf(inst, def)
  const node = host.clone!(copy)
  const points = host.pointsOf!(node, def.walk)
  const values = view.values
  // The copy holds a space in a text slot, so every one is written.
  const texts = def.texts
  for (let index = 0; index < texts.length; index++) {
    const hole = texts[index]!
    host.setText(
      pointNode(node, points, hole.point),
      textOf(values[hole.slot])
    )
  }
  // And nothing in an attribute slot.
  const attrs = def.attrs
  for (let index = 0; index < attrs.length; index++) {
    const hole = attrs[index]!
    const value = values[hole.slot]
    if (value !== undefined && value !== null && value !== false) {
      host.setAttr(
        pointNode(node, points, hole.point),
        hole.name,
        String(value),
        undefined
      )
    }
  }
  const rec = new Rec(view, node, def.parent ? unmade : undefined, inst)
  rec.points = points
  // A content slot holds text as a text slot does, or nodes.
  const contents = def.contents
  for (let index = 0; index < contents.length; index++) {
    const hole = contents[index]!
    const value = values[hole.slot]
    if (Array.isArray(value)) fillContent(inst, rec, hole, value)
    else host.setText(pointNode(node, points, hole.point), textOf(value))
  }
  if (def.handled.length > 0) host.row?.(node, rec)
  return rec
}

const noDomPoints: Array<globalThis.Node> = Object.freeze(
  []
) as unknown as Array<globalThis.Node>

// Walks a cloned DOM node using a fresh New-Space buffer (avoiding Old-Space
// write barriers) and returns only the kept points.
const walkDom = (
  root: globalThis.Node,
  from: ReadonlyArray<number>,
  next: ReadonlyArray<number>,
  keep: ReadonlyArray<number>
): Array<globalThis.Node> => {
  const kLen = keep.length
  if (kLen === 0) return noDomPoints
  const fLen = from.length
  const buf: Array<globalThis.Node> = new Array(fLen + 1)
  buf[0] = root
  for (let step = 0; step < fLen; step++) {
    const cur = buf[from[step]!]!
    buf[step + 1] = next[step] === 0 ? cur.firstChild! : cur.nextSibling!
  }
  if (kLen === 4) {
    return [buf[keep[0]!]!, buf[keep[1]!]!, buf[keep[2]!]!, buf[keep[3]!]!]
  }
  if (kLen === 2) return [buf[keep[0]!]!, buf[keep[1]!]!]
  if (kLen === 1) return [buf[keep[0]!]!]
  if (kLen === 3) return [buf[keep[0]!]!, buf[keep[1]!]!, buf[keep[2]!]!]
  const points: Array<globalThis.Node> = new Array(kLen)
  for (let j = 0; j < kLen; j++) points[j] = buf[keep[j]!]!
  return points
}

// Creates a contiguous run of elements of one template and places them into
// `parent`, hoisting per-template lookups out of the row loop. Returns the
// index of the first view after the run.
const createManyTemplates = (
  inst: Instance,
  parent: unknown,
  views: ReadonlyArray<View.Node<any, any>>,
  from: number,
  to: number,
  before: unknown,
  kids: Array<unknown>,
  base: number
): number => {
  const def = (views[from] as View.TemplateNode)["~t"]
  const host = inst.tree.host
  const copy = copyOf(inst, def)
  const texts = def.texts
  const attrs = def.attrs
  const contents = def.contents
  const tLen = texts.length
  const aLen = attrs.length
  const cLen = contents.length
  const parentKids = def.parent ? unmade : undefined
  const rowKey = def.handled.length > 0 ? host.rowKey : undefined

  if (host.rowKey !== undefined && cLen === 0) {
    const domCopy = copy as globalThis.Node
    const domParent = parent as globalThis.Node
    const domBefore = before as globalThis.Node | null
    const { from: wFrom, keep: wKeep, next: wNext } = def.walk
    const setAttr = host.setAttr
    let index = from
    for (; index < to; index++) {
      const view = views[index] as View.TemplateNode
      if (view["~t"] !== def) break
      const node = domCopy.cloneNode(true)
      const points = walkDom(node, wFrom, wNext, wKeep)
      const values = view.values
      for (let j = 0; j < tLen; j++) {
        const hole = texts[j]!
        ;((hole.point < 0 ? node : points[hole.point]) as globalThis.Text)
          .data = textOf(values[hole.slot])
      }
      for (let j = 0; j < aLen; j++) {
        const hole = attrs[j]!
        const value = values[hole.slot]
        if (value !== undefined && value !== null && value !== false) {
          setAttr(
            hole.point < 0 ? node : points[hole.point],
            hole.name,
            String(value),
            undefined
          )
        }
      }
      const rec = new Rec(view, node, parentKids, inst)
      rec.points = points
      if (rowKey !== undefined) (node as any)[rowKey] = rec
      kids[index - base] = rec
      if (domBefore === null) domParent.appendChild(node)
      else domParent.insertBefore(node, domBefore)
    }
    return index
  }

  let index = from
  const append = before === null ? host.append : undefined
  for (; index < to; index++) {
    const view = views[index] as View.TemplateNode
    if (view["~t"] !== def) break
    const made = createTemplate(inst, view)
    kids[index - base] = made
    if (append !== undefined) append(parent, made.node)
    else host.insert(parent, made.node, before)
  }
  return index
}

const noViews: ReadonlyArray<View.Node<any, any>> = Object.freeze([])

// What a content slot's record holds as its view: the nodes it holds, which
// `patchKids` patches from, on an element with nothing to release or restore.
const contentView = (
  children: ReadonlyArray<View.Node<any, any>>
): View.Element<any, any> =>
  ({
    _tag: "Element",
    props: View.noFields,
    children,
    mount: undefined
  }) as unknown as View.Element<any, any>

// The record of a template's content slot, of the ones the template's record
// holds as its kids, so releasing it releases what they hold. Made when a
// slot first holds nodes: a slot holding text needs none.
const contentRec = (inst: Instance, rec: Rec, hole: View.TemplateHole): Rec => {
  let kids = rec.kids
  if (kids === undefined || kids === unmade) {
    const contents = (rec.v as View.TemplateNode)["~t"].contents
    const points = rec.points!
    const root = rec.node
    kids = rec.kids = new Array(contents.length)
    for (let index = 0; index < contents.length; index++) {
      const owner = contents[index]!.owner
      kids[index] = new Rec(
        contentView(noViews),
        owner < 0 ? root : points[owner],
        undefined,
        inst
      )
    }
  }
  return kids[hole.index]!
}

// Patches a content slot's nodes to the ones `value` holds, or to none.
const patchNodes = (
  inst: Instance,
  slot: Rec,
  parent: unknown,
  views: ReadonlyArray<View.Node<any, any>>
): void => {
  slot.plain = false
  const current = slot.v as { children: ReadonlyArray<View.Node<any, any>> }
  patchKids(
    inst,
    slot,
    parent,
    current as unknown as View.Element<any, any>,
    views
  )
  current.children = views
}

// Puts nodes in a content slot that holds text: its text node is taken out,
// and kept to put back if the slot holds text again.
const fillContent = (
  inst: Instance,
  rec: Rec,
  hole: View.TemplateHole,
  value: ReadonlyArray<unknown>
): void => {
  const points = rec.points!
  const parent = hole.owner < 0 ? rec.node : points[hole.owner]
  inst.tree.host.remove(parent, pointNode(rec.node, points, hole.point))
  patchNodes(inst, contentRec(inst, rec, hole), parent, View.nodesIn(value))
}

// Patches a content slot that held `was` to `value`, when either is an array
// of nodes.
const patchContent = (
  inst: Instance,
  rec: Rec,
  hole: View.TemplateHole,
  was: unknown,
  value: unknown
): void => {
  if (!Array.isArray(was)) {
    return fillContent(inst, rec, hole, value as ReadonlyArray<unknown>)
  }
  const points = rec.points!
  const parent = hole.owner < 0 ? rec.node : points[hole.owner]
  const slot = rec.kids![hole.index]!
  if (Array.isArray(value)) {
    return patchNodes(inst, slot, parent, View.nodesIn(value))
  }
  // Text again: the nodes go, and the text node comes back.
  patchNodes(inst, slot, parent, noViews)
  const host = inst.tree.host
  const textNode = pointNode(rec.node, points, hole.point)
  host.setText(textNode, textOf(value))
  host.insert(parent, textNode, null)
}

// Patches an element a template made with the slots of the same template's
// next one: only the slots whose values changed are written. Handlers aren't
// among them: one is read off the values when its event comes.
const patchTemplate = (
  inst: Instance,
  rec: Rec,
  prev: View.TemplateNode,
  view: View.TemplateNode
): void => {
  rec.v = view
  // Patched, so `restore` looks inside it again, as for any element.
  rec.plain = false
  const host = inst.tree.host
  // Once the tree has set a property the host controls, the nodes of a
  // content slot given again have theirs written again, as a kept element's
  // are.
  const restores = inst.tree.restores === true
  const before = prev.values
  const after = view.values
  if (before === after) {
    if (restores) restore(host, rec)
    return
  }
  const points = rec.points!
  const root = rec.node
  const def = view["~t"]
  const dom = host.rowKey !== undefined
  const texts = def.texts
  for (let index = 0; index < texts.length; index++) {
    const hole = texts[index]!
    const value = after[hole.slot]
    if (value !== before[hole.slot]) {
      const target = hole.point < 0 ? root : points[hole.point]
      const text = textOf(value)
      if (dom) (target as globalThis.Text).data = text
      else host.setText(target, text)
    }
  }
  const attrs = def.attrs
  for (let index = 0; index < attrs.length; index++) {
    const hole = attrs[index]!
    const value = after[hole.slot]
    const was = before[hole.slot]
    if (value !== was) {
      writeAttr(
        host,
        hole,
        hole.point < 0 ? root : points[hole.point],
        value,
        was
      )
    }
  }
  const contents = def.contents
  for (let index = 0; index < contents.length; index++) {
    const hole = contents[index]!
    const value = after[hole.slot]
    const was = before[hole.slot]
    if (value === was) {
      if (restores && Array.isArray(value)) {
        restore(host, rec.kids![hole.index]!)
      }
    } else if (Array.isArray(value) || Array.isArray(was)) {
      patchContent(inst, rec, hole, was, value)
    } else {
      const target = hole.point < 0 ? root : points[hole.point]
      const text = textOf(value)
      if (dom) (target as globalThis.Text).data = text
      else host.setText(target, text)
    }
  }
}

/**
 * The views of the kids of `view`'s record, made by a template's
 * operations: one for each content slot, holding the slot's nodes.
 *
 * @internal
 */
export const kidViews = (
  view: View.TemplateNode
): ReadonlyArray<View.Node<any, any>> =>
  view["~t"].contents.map((hole) => {
    const value = view.values[hole.slot]
    return contentView(Array.isArray(value) ? View.nodesIn(value) : noViews)
  })

/**
 * The operations a template made with `Html.template` renders with.
 *
 * @internal
 */
export const kernel: View.TemplateKernel = {
  create: createTemplate as View.TemplateKernel["create"],
  createMany: createManyTemplates as View.TemplateKernel["createMany"],
  patch: patchTemplate as View.TemplateKernel["patch"]
}
