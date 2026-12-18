/**
 * Client half of the "Installed Plugin Notes" bundle.
 *
 * Mounts a hand-written Typert contribution for the `pluginNotes` namespace and
 * registers a "备注" (Notes) tab on the plugin-manager page. All UI controls are
 * plain React + inline styles (no UI-primitive package), themed with the
 * `--dsw-alias-*` design tokens (with light-theme fallbacks).
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-plugin-notes',
  factory(require) {
    const React = require('react')

    // Codecs the Typert wire accepts without a generated zod parser:
    //  - `src-json` passes descriptor validation as-is and round-trips raw JSON
    //    (used for the result, which the client reads through unchanged).
    //  - `strict` is required for every parameter by the client-side mount
    //    guard, and descriptor validation additionally requires a nonempty
    //    `typeSymbol` plus a `create` factory. `create` is only ever type-
    //    checked here (the wire carries raw JSON), so a no-op factory is fine.
    const JSON_CODEC = { mode: 'src-json' }
    const STRING_CODEC = { mode: 'strict', typeSymbol: 'string', create: () => ({}) }

    const CONTRIBUTION = {
      package: '@local/dsh-plugin-notes',
      descriptors: [
        {
          id: 'pluginNotes/getState',
          service: 'pluginNotes',
          namespace: 'pluginNotes',
          method: 'getState',
          invocation: { kind: 'direct' },
          parameters: [],
          result: JSON_CODEC,
        },
        {
          id: 'pluginNotes/setNote',
          service: 'pluginNotes',
          namespace: 'pluginNotes',
          method: 'setNote',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'moduleName', wire: 'moduleName', source: 'json', codec: STRING_CODEC },
            { name: 'text', wire: 'text', source: 'json', codec: STRING_CODEC },
          ],
          result: JSON_CODEC,
        },
      ],
    }

    function textOf(value, fallback) {
      if (typeof value === 'string') return value
      if (value && typeof value === 'object') {
        const keys = Object.keys(value)
        if (keys.length === 0) return fallback
        for (const k of ['zh-CN', 'zh', 'en-US', 'en']) {
          const v = value[k]
          if (typeof v === 'string' && v.length > 0) return v
        }
        const first = value[keys[0]]
        return typeof first === 'string' ? first : fallback
      }
      return fallback
    }

    const styles = {
      root: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '6px 0' },
      search: {
        width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: '8px',
        border: '1px solid var(--dsw-alias-border-base, #3a3a3f)',
        background: 'var(--dsw-alias-bg-base, #1e1e22)',
        color: 'var(--dsw-alias-text-primary, #ececec)',
        fontSize: '13px', outline: 'none',
      },
      row: {
        display: 'flex', gap: '10px', padding: '10px', borderRadius: '8px',
        border: '1px solid var(--dsw-alias-border-base, #2c2c31)',
        background: 'var(--dsw-alias-bg-surface, #232328)',
      },
      avatar: {
        width: '30px', height: '30px', borderRadius: '7px', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '13px', fontWeight: 600, color: '#fff',
        background: 'var(--dsw-alias-accent, #5a7cff)',
      },
      body: { flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 },
      title: { fontSize: '13px', fontWeight: 600, color: 'var(--dsw-alias-text-primary, #ececec)', overflowWrap: 'anywhere' },
      module: { fontSize: '11px', color: 'var(--dsw-alias-text-tertiary, #8a8a90)', overflowWrap: 'anywhere' },
      textarea: {
        width: '100%', boxSizing: 'border-box', minHeight: '52px', resize: 'vertical',
        padding: '7px 9px', borderRadius: '7px',
        border: '1px solid var(--dsw-alias-border-base, #3a3a3f)',
        background: 'var(--dsw-alias-bg-base, #1e1e22)',
        color: 'var(--dsw-alias-text-primary, #ececec)',
        fontSize: '12px', fontFamily: 'inherit', lineHeight: 1.5, outline: 'none',
      },
      actions: { display: 'flex', gap: '6px', alignItems: 'center' },
      button: {
        padding: '4px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px',
        border: '1px solid var(--dsw-alias-border-base, #3a3a3f)',
        background: 'var(--dsw-alias-bg-base, #26262b)',
        color: 'var(--dsw-alias-text-primary, #ececec)',
      },
      primary: {
        padding: '4px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px',
        border: '1px solid transparent', color: '#fff',
        background: 'var(--dsw-alias-accent, #5a7cff)',
      },
      empty: { padding: '24px 0', textAlign: 'center', color: 'var(--dsw-alias-text-tertiary, #8a8a90)', fontSize: '12px' },
      error: { padding: '8px 10px', borderRadius: '6px', background: 'rgba(224,83,83,0.12)', color: 'var(--dsw-alias-danger, #e05353)', fontSize: '12px', overflowWrap: 'anywhere' },
    }

    function errorText(err) {
      if (!err) return '未知错误'
      if (typeof err === 'string') return err
      if (err.message) return err.message
      return String(err)
    }

    function makeNotesTab(remote) {
      return function NotesTab() {
        const [plugins, setPlugins] = React.useState([])
        const [notes, setNotes] = React.useState({})
        const [query, setQuery] = React.useState('')
        const [loading, setLoading] = React.useState(true)
        const [error, setError] = React.useState('')
        const [saving, setSaving] = React.useState(null)

        const load = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const res = await remote.getState()
            if (res.ok) {
              setPlugins(Array.isArray(res.value.plugins) ? res.value.plugins : [])
              setNotes(res.value.notes && typeof res.value.notes === 'object' ? res.value.notes : {})
            } else {
              setError(errorText(res.error))
            }
          } catch (e) {
            setError(errorText(e))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => { load() }, [load])

        const save = React.useCallback(async (moduleName, text) => {
          setSaving(moduleName)
          setError('')
          try {
            const res = await remote.setNote(moduleName, text)
            if (res.ok) {
              setNotes(res.value.notes && typeof res.value.notes === 'object' ? res.value.notes : {})
            } else {
              setError(errorText(res.error))
            }
          } catch (e) {
            setError(errorText(e))
          } finally {
            setSaving(null)
          }
        }, [])

        const q = query.trim().toLowerCase()
        const filtered = plugins.filter((p) => {
          if (!q) return true
          const moduleName = p.moduleName || ''
          const title = textOf(p.meta && p.meta.title, '')
          return `${moduleName} ${title}`.toLowerCase().includes(q)
        })

        return React.createElement('div', { style: styles.root },
          React.createElement('input', {
            style: styles.search,
            placeholder: '搜索插件…',
            value: query,
            onChange: (e) => setQuery(e.target.value),
          }),
          error ? React.createElement('div', { style: styles.error }, error) : null,
          loading ? React.createElement('div', { style: styles.empty }, '加载中…') : null,
          !loading && filtered.length === 0 ? React.createElement('div', { style: styles.empty }, '没有匹配的插件') : null,
          filtered.map((p) => {
            const moduleName = p.moduleName || ''
            const title = textOf(p.meta && p.meta.title, moduleName)
            const note = typeof notes[moduleName] === 'string' ? notes[moduleName] : ''
            const isSaving = saving === moduleName
            const key = (p.entryId && String(p.entryId)) || moduleName
            return React.createElement('div', { key, style: styles.row },
              React.createElement('div', { style: styles.avatar }, (title || '?').slice(0, 1).toUpperCase()),
              React.createElement('div', { style: styles.body },
                React.createElement('div', { style: styles.title }, title),
                title !== moduleName ? React.createElement('div', { style: styles.module }, moduleName) : null,
                React.createElement('textarea', {
                  style: styles.textarea,
                  placeholder: '添加备注…',
                  value: note,
                  onChange: (e) => {
                    const v = e.target.value
                    setNotes((prev) => ({ ...prev, [moduleName]: v }))
                  },
                }),
                React.createElement('div', { style: styles.actions },
                  React.createElement('button', {
                    style: styles.primary,
                    disabled: isSaving,
                    onClick: () => save(moduleName, notes[moduleName] || ''),
                  }, isSaving ? '保存中…' : '保存'),
                  React.createElement('button', {
                    style: styles.button,
                    disabled: isSaving,
                    onClick: () => save(moduleName, ''),
                  }, '清除'),
                ),
              ),
            )
          }),
        )
      }
    }

    return {
      inject: ['remote', 'slots'],
      async apply(ctx) {
        const unmountRemote = await ctx.remote.$mount(CONTRIBUTION)
        // The `remote.pluginNotes` namespace only becomes readable after it is
        // declared as a dependency, so scope the UI under an injected child ctx
        // (the same pattern cot-translation uses for `remote.cotTranslation`).
        const ui = ctx.inject(['remote.pluginNotes', 'slots'], (child) => {
          const NotesTab = makeNotesTab(child.remote.pluginNotes)
          child.slots.inject('plugins.tab', () =>
            child.slots.register(
              { name: 'plugins.tab', id: 'plugin-notes', order: 10, label: '备注' },
              NotesTab,
            ),
          )
        })
        try {
          await ui
        } catch (error) {
          await ui.dispose()
          await unmountRemote()
          throw error
        }
        return async () => {
          await ui.dispose()
          await unmountRemote()
        }
      },
    }
  },
})
