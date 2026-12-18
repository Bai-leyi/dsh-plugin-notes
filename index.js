/**
 * Host half of the "Installed Plugin Notes" bundle.
 *
 * Exposes a Typert Remote service `pluginNotes` with two methods:
 *   - getState()                     -> { plugins, notes }
 *   - setNote(moduleName, text)      -> { notes }
 *
 * Notes are persisted as a flat object under the bundle's own `config.notes`
 * field, via the `configEditor` service (the standard Config persistence path).
 *
 * The `@Remote` contract is declared by hand (no codegen, no build step): the
 * gateway's source-mode discovery reads this service's `typertRemote` binding
 * and the method list under the Typert protocol's remote-methods descriptor.
 *
 * The service is registered through `ctx.reflect.provide` instead of extending
 * cordis `Service`, so this file needs no imports — a local-directory bundle is
 * symlinked from outside `node_modules` and therefore cannot resolve bare
 * package specifiers such as `@deepseek-ai/cordis`.
 */
const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'

class PluginNotesService {
  constructor(ctx, config) {
    this.ctx = ctx
    this.name = 'pluginNotes'
    this.config = config ?? {}
    // Source-mode binding: the gateway's `collectSrcClaims` walks `ctx.reflect.props`
    // and reads this frozen `{ service, serviceKey, namespace }` shape.
    this.typertRemote = Object.freeze({
      service: this,
      serviceKey: 'pluginNotes',
      namespace: 'pluginNotes',
    })
  }

  async getState() {
    const manager = this.ctx.get('pluginManager')
    const plugins = manager ? await manager.listPlugins() : []
    const notes = (this.config.notes && typeof this.config.notes === 'object')
      ? this.config.notes
      : {}
    return { plugins, notes }
  }

  async setNote(moduleName, text) {
    const editor = this.ctx.get('configEditor')
    const entry = this.ctx.fiber && this.ctx.fiber.entry
    if (!editor || !entry) {
      throw new Error('notes: configEditor or fiber entry is unavailable')
    }
    let next = {}
    await editor.edit(entry, (prev) => {
      const base = (prev && prev.notes && typeof prev.notes === 'object')
        ? { ...prev.notes }
        : {}
      next = { ...base }
      if (typeof text !== 'string' || text.length === 0) {
        delete next[moduleName]
      } else {
        next[moduleName] = text
      }
      return { ...(prev ?? {}), notes: next }
    })
    return { notes: next }
  }
}

Object.defineProperty(PluginNotesService.prototype, REMOTE_METHOD_DESCRIPTOR, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      Object.freeze({ method: 'getState', invocation: Object.freeze({ kind: 'direct' }) }),
      Object.freeze({ method: 'setNote', invocation: Object.freeze({ kind: 'direct' }) }),
    ]),
  }),
})

export function apply(ctx, config) {
  ctx.reflect.provide('pluginNotes', new PluginNotesService(ctx, config))
}
