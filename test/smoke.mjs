// Smoke test: loads client.js with a stubbed module loader and React, then
// exercises apply() registration and the editor store contract. No browser needed.
import assert from 'node:assert'

let entry
globalThis.window = {
  __ModuleLoader__: {
    load(value) { entry = value },
  },
}
globalThis.document = { createElement() { return { style: {}, remove() {} } }, body: { append() {} } }

await import('../client.js')

assert.equal(entry.id, 'dsh-chat-image-editor')
assert.equal(typeof entry.factory, 'function')

const React = {
  createElement(type, props, ...children) { return { type, props, children } },
  Fragment: Symbol('fragment'),
}

const required = []
const mod = entry.factory((name) => {
  required.push(name)
  if (name === 'react') return React
  throw new Error(`unexpected require: ${name}`)
})
assert.deepEqual(required, ['react'])
assert.deepEqual(mod.inject, ['slots', 'locale', 'contextMenus'])
assert.equal(typeof mod.apply, 'function')

const slots = {}
const locales = {}
const menus = []
const ctx = {
  effect(fn) { return fn() },
  slots: {
    inject(key, callback) { callback() },
    register(options, component) {
      slots[options.name] = { options, component }
      return () => {}
    },
  },
  locale: {
    register(ns, dicts) {
      locales[ns] = dicts
      return () => {}
    },
    bind(ns) {
      return (key, params) => {
        const text = locales[ns]?.zh?.[key] ?? `${ns}:${key}`
        return params === undefined
          ? text
          : text.replace(/\{(\w+)\}/g, (match, name) => name in params ? String(params[name]) : match)
      }
    },
  },
  contextMenus: {
    register(contribution) {
      menus.push(contribution)
      return () => {}
    },
  },
}

mod.apply(ctx)

// locale dictionaries
assert.ok(locales.imageEditor, 'locale registered')
assert.equal(locales.imageEditor.zh['action.edit'], '编辑图片')
assert.equal(locales.imageEditor.en['action.edit'], 'Edit image')
assert.deepEqual(Object.keys(locales.imageEditor.zh).sort(), Object.keys(locales.imageEditor.en).sort())

// slots
assert.ok(slots['contextMenu.icon'], 'menu icon slot registered')
assert.equal(slots['contextMenu.icon'].options.key, 'imageEditor.edit')
const overlay = slots['shell.overlay']
assert.ok(overlay, 'overlay slot registered')
assert.equal(overlay.options.id, 'image-editor')
assert.equal(overlay.options.locale, 'imageEditor')
const injected = overlay.options.inject()
assert.equal(injected.t('action.edit'), '编辑图片')
const editor = injected.editor
assert.ok(editor, 'overlay receives editor store')

// context menu contribution
assert.equal(menus.length, 1)
const menu = menus[0]
assert.equal(menu.id, 'image-editor.edit')
assert.equal(menu.target, 'image')

// store contract: open/close, subscribers, and menu action wiring
let notified = 0
const unsubscribe = editor.subscribe(() => { notified += 1 })
assert.equal(editor.get(), null)
const actions = menu.resolve({ url: 'https://example.test/a.png', name: 'a.png', mediaType: 'image/png' })
assert.equal(actions.length, 1)
assert.equal(actions[0].label, '编辑图片')
assert.equal(actions[0].icon.key, 'imageEditor.edit')
actions[0].run()
const request = editor.get()
assert.equal(request.url, 'https://example.test/a.png')
assert.equal(request.name, 'a.png')
assert.equal(request.mediaType, 'image/png')
assert.ok(request.seq > 0)
assert.equal(notified, 1)
editor.close()
assert.equal(editor.get(), null)
assert.equal(notified, 2)
unsubscribe()
editor.open({ url: 'blob:x' })
assert.equal(notified, 2, 'unsubscribed listener is not notified')

// every locale key used by the editor must exist in both dictionaries
const reference = locales.imageEditor.zh
assert.ok(Object.keys(locales.imageEditor.en).every((key) => key in reference))

console.log('smoke ok', {
  slots: Object.keys(slots),
  menuActions: actions.map((action) => action.id),
  localeKeys: Object.keys(locales.imageEditor.zh).length,
})
