# dsh-chat-image-editor

Edit and annotate images right inside a DeepSeek Harness conversation. Right-click any image in the chat — one you sent or one the assistant sent — choose **Edit image**, and work on it in a full-screen editor: freehand pen, lines, arrows, circles, rectangles, text, crop, undo/redo, colour and stroke width, then copy the result or download it as PNG.

A normal DSH bundle plugin: it declares `dsh.bundle`, ships a host entry and a browser-side client, and never patches shipped files. It extends the official conversation image context menu and renders inside the official `shell.overlay` slot, so it follows the current theme and locale.

## Install

From npm (recommended):

```sh
dsh plugin add dsh-chat-image-editor
```

If the release is less than a day old, pnpm may resolve an older version; name the version explicitly: `dsh plugin add dsh-chat-image-editor@0.1.0`.

From source:

```sh
dsh plugin add github:attackscat/dsh-chat-image-editor
```

Then restart DSH web (or the desktop app), refresh the page, and right-click an image in a conversation.

## Usage

1. Right-click an image in the conversation (or use its context-menu button) and choose **Edit image**.
2. Pick a tool in the toolbar and work on the canvas.
3. **Copy** puts the result on the clipboard; **Download** saves it as PNG.

Keyboard: `Ctrl+Z` undo, `Ctrl+Shift+Z` / `Ctrl+Y` redo, `Esc` closes the editor (or cancels an active text box / crop selection), `Shift` while dragging constrains lines to 45° steps and shapes to square/circle.

## Tools

| Tool | Behaviour |
| --- | --- |
| Pen | Freehand drawing with the selected colour and width. |
| Line | Drag to draw a straight line; hold `Shift` to constrain. |
| Arrow | Drag to draw an arrow; hold `Shift` to constrain. |
| Circle | Drag to draw an ellipse; hold `Shift` for a circle. |
| Rectangle | Drag to draw a rectangle; hold `Shift` for a square. |
| Text | Click to place a text box, type, `Enter` to confirm. Font size follows the toolbar. |
| Crop | Drag the keep-area, then press **Apply crop**. |
| Undo / Redo | Up to 24 steps of history. |
| Colour | Eight presets plus a custom colour picker. |
| Reset | Restore the untouched original image. |

## Limits

- Editing happens entirely in the browser. Nothing is written back to the conversation or to the original file; the result leaves through copy or download.
- The canvas is capped at 4096 px on its longest edge to bound memory; larger images are scaled down proportionally.
- The image pixels must be readable. A cross-origin or authorization policy that blocks reading the bitmap shows a load error instead.
- **Copy** uses the browser clipboard image write API and needs a Chromium-based client; use **Download** when copying is refused.

## Development

```sh
node test/smoke.mjs   # loads client.js with a stubbed module loader, no browser needed
```

The plugin has no runtime dependencies beyond `react`, which DSH provides to client modules.

## License

MIT
