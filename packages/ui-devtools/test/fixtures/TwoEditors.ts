import { Command, Component, MessageLog, Mount, UiSchema } from "@effect/ui"
import { BrowserHost, Html, HtmlSubscription } from "@effect/ui/html"
import { HtmlLocator } from "@effect/ui/html/testing"
import { Deferred, Effect, Redacted, Schema } from "effect"

const wait = (ms: number) =>
  Effect.promise(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))

// Waits until the page shows what the next step needs: on a busy machine a
// timer runs late, and a step taken too early logs another order.
const until = Effect.fnUntraced(function*(
  what: string,
  ready: () => boolean
) {
  for (let waited = 0; !ready(); waited += 5) {
    if (waited >= 2000) {
      return yield* Effect.die(new Error(`TwoEditors: ${what} never happened`))
    }
    yield* wait(5)
  }
})

// The end of n1's save while `play` runs. `play` ends it between n2's save
// starting and Escape, where a 40 ms timer would race the clicks around it.
let n1Saved: Deferred.Deferred<void> | undefined

export const EditorMessage = UiSchema.TaggedEnum({
  UpdatedDraft: { text: Schema.String },
  ClickedSave: {},
  SucceededSaveNote: { savedAt: Schema.String },
  FailedSaveNote: { reason: Schema.String },
  PressedEscape: {},
  ReceivedPresence: { viewers: Schema.Number },
  CompletedFocusBody: {}
})

class SaveNote extends Command.Service<SaveNote>()(
  "notes/SaveNote",
  {
    args: {
      noteId: Schema.String,
      text: Schema.String,
      token: Schema.Redacted(Schema.String)
    },
    success: EditorMessage,
    group: ["noteId"],
    mode: "switch"
  }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function*() {
      yield* wait(15)
      return Effect.fn("Notes.save")(function*({ noteId }) {
        yield* Effect.withSpan(
          noteId !== "n1"
            ? wait(100_000)
            : n1Saved === undefined
            ? wait(40)
            : Deferred.await(n1Saved),
          "PUT /notes/" + noteId
        )
        return EditorMessage.SucceededSaveNote({
          savedAt: "2026-11-22T18:10:00Z"
        })
      })
    })
  )
}

const FocusBody = Mount.make(
  "FocusBody",
  { args: { noteId: Schema.String } },
  (node: HTMLElement) => Effect.sync(() => node.focus())
)

const EditorNoDeps = Html.component({
  name: "Editor",
  props: Schema.Struct({
    noteId: Schema.String,
    token: Schema.Redacted(Schema.String)
  }),
  model: Schema.Struct({
    draft: Schema.String,
    saved: Schema.String,
    status: Schema.Literals(["Clean", "Dirty", "Saving", "Saved"]),
    viewers: Schema.Number,
    linkPickerOpen: Schema.Boolean
  }),
  message: EditorMessage
}).make({
  init: () => ({
    draft: "",
    saved: "",
    status: "Clean" as const,
    viewers: 1,
    linkPickerOpen: false
  }),
  update: {
    UpdatedDraft: ($, { text }) =>
      $.evolve({ draft: text, status: "Dirty" as const }),
    ClickedSave: ($) =>
      $.evolve({ status: "Saving" as const }).run(
        SaveNote.make({
          noteId: $.props.noteId,
          text: $.model.draft,
          token: $.props.token
        })
      ),
    SucceededSaveNote: ($) =>
      $.evolve({ saved: $.model.draft, status: "Saved" as const }),
    FailedSaveNote: ($) => $.evolve({ status: "Dirty" as const }),
    PressedEscape: ($) =>
      $.evolve({ linkPickerOpen: false }).run(
        Command.interrupt(SaveNote, { noteId: $.props.noteId })
      ),
    ReceivedPresence: ($, { viewers }) => $.evolve({ viewers }),
    CompletedFocusBody: ($) => $.model
  },
  subscriptions: () => [
    HtmlSubscription.onDocument(
      "keydown",
      ({ key }) => key === "Escape" ? EditorMessage.PressedEscape() : undefined
    )
  ],
  view: (h, model) =>
    h.section.attr("aria-label", "Editor " + h.props.noteId).children(
      h.textarea.attr("aria-label", "Body " + h.props.noteId).value(model.draft)
        .on("input", ({ value }) => EditorMessage.UpdatedDraft({ text: value }))
        .onMount(
          FocusBody({ noteId: h.props.noteId }).pipe(
            Mount.map(() => EditorMessage.CompletedFocusBody())
          )
        ),
      h.button.on("click", EditorMessage.ClickedSave()).children(
        "Save " + h.props.noteId
      ),
      h.p(model.status)
    )
})
const Editor = EditorNoDeps.pipe(Component.provide(SaveNote.layer))

const WorkspaceMessage = UiSchema.TaggedEnum({
  ClickedClose: { noteId: Schema.String }
})
const Workspace = Html.component({
  name: "Workspace",
  model: Schema.Struct({ open: Schema.Array(Schema.String) }),
  message: WorkspaceMessage
}).make({
  init: () => ({ open: ["n1", "n2"] }),
  update: {
    ClickedClose: ($, { noteId }) =>
      $.evolve({ open: $.model.open.filter((id) => id !== noteId) })
  },
  view: (h, model) =>
    h.main(
      model.open.map((noteId) =>
        h.div.key(noteId).children(
          Editor(h, {
            key: noteId,
            props: { noteId, token: Redacted.make("tok_live_9f2c") }
          }),
          h.button.on("click", WorkspaceMessage.ClickedClose({ noteId }))
            .children(
              "Close " + noteId
            )
        )
      )
    )
})

export type Capture = "interrupted" | "open" | "closed" | "switched"

export const play = Effect.fnUntraced(function*(capture: Capture) {
  const app = document.body.appendChild(document.createElement("div"))
  yield* Effect.addFinalizer(() => Effect.sync(() => app.remove()))
  const saved = yield* Deferred.make<void>()
  n1Saved = saved
  yield* BrowserHost.mountEffect(Workspace, {}, app)
  const body = (id: string) =>
    HtmlLocator.getByRole(app, "textbox", {
      name: "Body " + id
    }) as HTMLTextAreaElement
  const button = (label: string) =>
    HtmlLocator.getByRole(app, "button", { name: label })
  const status = (id: string) =>
    app.querySelector(`[aria-label="Editor ${id}"] p`)?.textContent
  yield* wait(60)
  // Both editors' Layers are ready and their mounts have focused the bodies,
  // n2's last.
  yield* until(
    "focus in Body n2",
    () =>
      document.activeElement ===
        app.querySelector(`[aria-label="Body n2"]`)
  )

  HtmlLocator.type(body("n1"), "Ship the inspector")
  yield* wait(20)
  HtmlLocator.click(button("Save n1"))
  yield* wait(10)
  HtmlLocator.type(body("n2"), "Follow the command")
  yield* wait(20)
  HtmlLocator.click(button("Save n2"))
  yield* wait(10)
  yield* until("n2 saving", () => status("n2") === "Saving")
  if (n1Saved === saved) n1Saved = undefined
  yield* Deferred.succeed(saved, undefined)
  yield* until("n1 saved", () => status("n1") === "Saved")
  yield* wait(110)
  if (capture === "interrupted") {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
    yield* wait(60)
    HtmlLocator.click(button("Close n2"))
    yield* wait(60)
  }
  if (capture === "closed") {
    HtmlLocator.click(button("Close n2"))
    yield* wait(60)
  }
  if (capture === "switched") {
    HtmlLocator.click(button("Save n2"))
    yield* wait(60)
  }
  return app
})

export const record = Effect.fnUntraced(function*(capture: Capture) {
  const log = MessageLog.makeMemory({ size: 500 })
  yield* play(capture).pipe(Effect.provideService(MessageLog.MessageLog, log))
  const encoder = MessageLog.makeEncoder()
  return log.entries().map((entry) => encoder.encode(entry))
}, Effect.scoped)
