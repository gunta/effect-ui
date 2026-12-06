import { BrowserHost, Html, HtmlHydrate, HtmlServer } from "@effect/ui/html"
import { ssr } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { Effect, Layer, Schema } from "effect"
// The `effect/testing` barrel pulls in `node:assert`.
import * as TestClock from "effect/testing/TestClock"

const app = Html.component({
  name: "App",
  model: Schema.Struct({}),
  message: Schema.Never
})

const Popover = app.make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.div.popover("manual", true).children("Cookies")
})

const Modal = app.make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.dialog.modal(true).children("Terms")
})

// An open dialog that isn't modal needs no window, so it hydrates without the iframe.
const Dialog = app.make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.dialog.open(true).children("Notes")
})

const hydrates = (App: typeof Popover, selector: string) =>
  Effect.runPromise(
    ssr(App, {}).pipe(
      Effect.map(({ container, document }) => ({
        open: container.querySelector(selector) !== null,
        window: document.defaultView !== null
      })),
      Effect.scoped,
      Effect.provide(Layer.mergeAll(TestHost.layer(), TestClock.layer()))
    )
  ).catch(String)

const namedControls = Effect.gen(function*() {
  const form = (client: boolean) =>
    app.make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        h.form.attr("data-keep", "yes").attr(
          "data-stale",
          client ? undefined : "yes"
        ).attr("action", client ? "javascript:alert(1)" : undefined).children(
          h.select.attr("name", "attributes").children(h.option("one")),
          h.input.attr("name", "localName")
        )
    })
  const server = yield* HtmlServer.renderToHtml(form(false), {})
  const container = document.createElement("div")
  container.innerHTML = server.html
  const served = container.querySelector("form")!
  const root = yield* HtmlHydrate.hydrateEffect(
    form(true),
    {},
    container,
    server.state
  )
  yield* root.adopted
  return container.querySelector("form") === served &&
    !served.hasAttribute("data-stale") &&
    !served.hasAttribute("action")
})

const groupedControls = Effect.gen(function*() {
  const App = app.make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) =>
      h.div(
        h.details.attr("name", "one").attr("open", ""),
        ...["one", "two"].map((name) =>
          h.section(h.details.attr("name", name).attr("open", ""))
        ),
        ...["one", "one", "two"].map((name) =>
          h.label(
            h.input.attr("type", "radio").attr("name", name).attr("checked", "")
          )
        )
      )
  })
  const container = document.body.appendChild(document.createElement("div"))
  yield* BrowserHost.mountEffect(App, {}, container)
  return {
    details: [...container.querySelectorAll("details")].map((node) =>
      node.open
    ),
    radios: [...container.querySelectorAll("input")].map((node) => node.checked)
  }
})

// One page per case, so each is checked against the iframe gate on its own.
Promise.all([
  hydrates(Popover, ":popover-open"),
  hydrates(Modal, ":modal"),
  hydrates(Dialog, "dialog[open]"),
  Effect.runPromise(Effect.scoped(namedControls)),
  Effect.runPromise(Effect.scoped(groupedControls))
]).then(([popover, modal, dialog, form, groups]) => {
  Object.assign(globalThis, {
    results: { popover, modal, dialog, form, ...groups }
  })
  document.body.setAttribute("data-ready", "")
})
