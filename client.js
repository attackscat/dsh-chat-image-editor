window.__ModuleLoader__.load({
  id: 'dsh-chat-image-editor',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Maximum stored undo snapshots. */
    const HISTORY_LIMIT = 24
    /** Upper bound for all undo snapshots, in bytes of canvas RGBA data. */
    const HISTORY_BUDGET = 96 * 1024 * 1024
    /** Longest canvas edge kept in memory. */
    const MAX_EDGE = 4096

    const zh = {
      'action.edit': '编辑图片',
      'editor.title': '图片编辑',
      'editor.close': '关闭',
      'editor.loading': '正在载入图片…',
      'editor.loadFailed': '图片载入失败',
      'editor.loadFailedHint': '可能受跨域或授权限制，无法读取这张图片的像素。',
      'editor.retry': '重试',
      'tool.pen': '画笔',
      'tool.line': '直线',
      'tool.arrow': '箭头',
      'tool.ellipse': '圆圈',
      'tool.rect': '矩形',
      'tool.text': '文字',
      'tool.crop': '裁剪',
      'tool.undo': '撤销',
      'tool.redo': '重做',
      'tool.color': '颜色',
      'tool.customColor': '自定义颜色',
      'tool.width': '粗细',
      'tool.fontSize': '字号',
      'action.reset': '还原原图',
      'action.copy': '复制',
      'action.download': '下载',
      'crop.apply': '应用裁剪',
      'crop.cancel': '取消',
      'hint.pen': '在图片上拖动即可涂画批注。',
      'hint.line': '拖动绘制直线，按住 Shift 约束方向。',
      'hint.arrow': '拖动绘制箭头，按住 Shift 约束方向。',
      'hint.ellipse': '拖动绘制圆圈，按住 Shift 画正圆。',
      'hint.rect': '拖动绘制矩形，按住 Shift 画正方形。',
      'hint.text': '单击图片任意位置输入文字，按 Enter 确认。',
      'hint.crop': '拖动框选要保留的区域，再点「应用裁剪」。',
      'hint.cropReady': '已框选区域，点「应用裁剪」保留它，或点「取消」。',
      'status.size': '{w} × {h} px',
      'notice.copied': '已复制标注后的图片。',
      'notice.copyFailed': '复制失败，请改用下载。',
      'notice.downloaded': '已开始下载。',
      'notice.exportFailed': '导出失败，请重试。',
      'notice.crossOrigin': '这张图受跨域限制，无法导出修改结果，请改用原图另存。',
      'notice.resetDone': '已还原为原图。',
    }

    const en = {
      'action.edit': 'Edit image',
      'editor.title': 'Image editor',
      'editor.close': 'Close',
      'editor.loading': 'Loading image…',
      'editor.loadFailed': 'Could not load the image',
      'editor.loadFailedHint': 'The image pixels may be blocked by cross-origin or authorization rules.',
      'editor.retry': 'Retry',
      'tool.pen': 'Draw',
      'tool.line': 'Line',
      'tool.arrow': 'Arrow',
      'tool.ellipse': 'Circle',
      'tool.rect': 'Rectangle',
      'tool.text': 'Text',
      'tool.crop': 'Crop',
      'tool.undo': 'Undo',
      'tool.redo': 'Redo',
      'tool.color': 'Color',
      'tool.customColor': 'Custom color',
      'tool.width': 'Stroke',
      'tool.fontSize': 'Text size',
      'action.reset': 'Reset',
      'action.copy': 'Copy',
      'action.download': 'Download',
      'crop.apply': 'Apply crop',
      'crop.cancel': 'Cancel',
      'hint.pen': 'Drag on the image to annotate it.',
      'hint.line': 'Drag to draw a line. Hold Shift to constrain it.',
      'hint.arrow': 'Drag to draw an arrow. Hold Shift to constrain it.',
      'hint.ellipse': 'Drag to draw a circle. Hold Shift for a perfect circle.',
      'hint.rect': 'Drag to draw a rectangle. Hold Shift for a square.',
      'hint.text': 'Click the image and type. Press Enter to place the text.',
      'hint.crop': 'Drag to select the area to keep, then choose Apply crop.',
      'hint.cropReady': 'Area selected. Choose Apply crop to keep it, or Cancel.',
      'status.size': '{w} × {h} px',
      'notice.copied': 'Annotated image copied.',
      'notice.copyFailed': 'Copy failed. Please download instead.',
      'notice.downloaded': 'Download started.',
      'notice.exportFailed': 'Export failed. Please try again.',
      'notice.crossOrigin': 'This image is blocked by cross-origin rules, so the edit cannot be exported. Please save the original instead.',
      'notice.resetDone': 'Restored the original image.',
    }

    const PALETTE = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#0a84ff', '#af52de', '#111827', '#ffffff']
    const TOOLS = [
      { id: 'pen', label: 'tool.pen', icon: 'pen' },
      { id: 'line', label: 'tool.line', icon: 'line' },
      { id: 'arrow', label: 'tool.arrow', icon: 'arrow' },
      { id: 'ellipse', label: 'tool.ellipse', icon: 'circle' },
      { id: 'rect', label: 'tool.rect', icon: 'rect' },
      { id: 'text', label: 'tool.text', icon: 'text' },
      { id: 'crop', label: 'tool.crop', icon: 'crop' },
    ]
    const ICONS = {
      pen: 'M2.2 13.8l1.1-3.7 7.4-7.4a1.6 1.6 0 0 1 2.3 0l1.3 1.3a1.6 1.6 0 0 1 0 2.3l-7.4 7.4-3.7 1.1z',
      line: 'M2.5 13.5l11-11',
      arrow: 'M2.5 13.5l11-11M7.5 2.5h6v6',
      circle: 'M8 1.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 8 1.8z',
      rect: 'M2.2 2.2h11.6v11.6H2.2z',
      text: 'M2.5 2.5h11M8 2.5v11M5.2 13.5h5.6',
      crop: 'M4.5 1.5v10a2 2 0 0 0 2 2h8M1.5 4.5h10a2 2 0 0 1 2 2v8',
      undo: 'M5.5 3L2 6.5 5.5 10M2 6.5h6.5a4.5 4.5 0 0 1 0 9H6',
      redo: 'M10.5 3L14 6.5 10.5 10M14 6.5H7.5a4.5 4.5 0 0 0 0 9H10',
      download: 'M8 1.5v9M4.5 7L8 10.5 11.5 7M2 13.5h12',
      copy: 'M5.5 5.5h8v8h-8zM2.5 10.5v-8h8',
      reset: 'M3 8a5 5 0 1 1 1.6 3.6M3 8V4.5M3 8h3.5',
      close: 'M4 4l8 8M12 4l-8 8',
      edit: 'M1.5 2.5h8v8h-8zM9.5 12.5l4.5-4.5 2 2-4.5 4.5-2.5.5z',
    }

    const CSS = `
.dsh-image-editor {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-mask-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  pointer-events: auto;
}
.dsh-image-editor-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1180px;
  height: 100%;
  max-height: 780px;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-base);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3);
  outline: none;
}
.dsh-image-editor-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-image-editor-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-image-editor-heading-icon {
  display: inline-flex;
  color: var(--dsw-alias-brand-primary);
}
.dsh-image-editor-name {
  overflow: hidden;
  max-width: 320px;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-image-editor-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.dsh-image-editor-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  cursor: pointer;
}
.dsh-image-editor-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-image-editor-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.dsh-image-editor-btn--primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
}
.dsh-image-editor-btn--primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover);
}
.dsh-image-editor-btn--icon {
  width: 30px;
  padding: 0;
  justify-content: center;
}
.dsh-image-editor-body {
  display: flex;
  flex: 1;
  min-height: 0;
}
.dsh-image-editor-toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 172px;
  flex: none;
  padding: 12px;
  overflow-y: auto;
  border-right: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-image-editor-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.dsh-image-editor-tool {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  cursor: pointer;
}
.dsh-image-editor-tool:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.dsh-image-editor-tool--active,
.dsh-image-editor-tool--active:hover {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.dsh-image-editor-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dsh-image-editor-section-label {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-image-editor-swatches {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.dsh-image-editor-swatch {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  cursor: pointer;
}
.dsh-image-editor-swatch--active {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.dsh-image-editor-color {
  width: 100%;
  height: 26px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
}
.dsh-image-editor-range {
  width: 100%;
  accent-color: var(--dsw-alias-brand-primary);
}
.dsh-image-editor-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-image-editor-row input[type="range"] {
  flex: 1;
  min-width: 0;
}
.dsh-image-editor-row-value {
  min-width: 20px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-image-editor-history {
  display: flex;
  gap: 6px;
}
.dsh-image-editor-history .dsh-image-editor-btn {
  flex: 1;
  justify-content: center;
  height: 28px;
}
.dsh-image-editor-stage {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  align-items: center;
  justify-content: center;
  padding: 16px;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-image-editor-canvaswrap {
  position: relative;
  flex: none;
  background-color: #ffffff;
  background-image:
    linear-gradient(45deg, #e6e6e6 25%, transparent 25%),
    linear-gradient(-45deg, #e6e6e6 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e6e6e6 75%),
    linear-gradient(-45deg, transparent 75%, #e6e6e6 75%);
  background-size: 16px 16px;
  background-position: 0 0, 0 8px, 8px -8px, -8px 0;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.16);
}
.dsh-image-editor-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: crosshair;
  touch-action: none;
}
.dsh-image-editor-textinput {
  position: absolute;
  z-index: 3;
  min-width: 140px;
  padding: 2px 6px;
  border: 1px solid var(--dsw-alias-brand-primary);
  border-radius: 4px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 94%, transparent);
  outline: none;
  line-height: 1.2;
}
.dsh-image-editor-cropbar {
  position: absolute;
  left: 50%;
  bottom: 16px;
  display: flex;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-base);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  transform: translateX(-50%);
}
.dsh-image-editor-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
}
.dsh-image-editor-overlay--error {
  color: var(--dsw-alias-label-primary);
}
.dsh-image-editor-spinner {
  width: 22px;
  height: 22px;
  border: 2px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-brand-primary);
  border-radius: 999px;
  animation: dshImageEditorSpin 0.9s linear infinite;
}
@keyframes dshImageEditorSpin {
  to { transform: rotate(360deg); }
}
.dsh-image-editor-error-title {
  font-size: 14px;
  font-weight: 600;
}
.dsh-image-editor-error-hint {
  max-width: 380px;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-image-editor-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 32px;
  padding: 0 16px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-image-editor-notice {
  color: var(--dsw-alias-label-secondary);
}
.dsh-image-editor-meta {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
.dsh-image-editor-menu-icon {
  display: inline-flex;
}
`

    // ---------- shared editor store ----------

    let current = null
    let sequence = 0
    const listeners = new Set()

    const editor = {
      get() { return current },
      subscribe(fn) {
        listeners.add(fn)
        return () => { listeners.delete(fn) }
      },
      open(target) {
        sequence += 1
        current = {
          seq: sequence,
          url: target.url,
          name: typeof target.name === 'string' ? target.name : '',
          mediaType: typeof target.mediaType === 'string' ? target.mediaType : '',
        }
        for (const fn of listeners) fn()
      },
      close() {
        if (current === null) return
        current = null
        for (const fn of listeners) fn()
      },
    }

    // ---------- image helpers ----------

    function cloneCanvas(source) {
      const copy = document.createElement('canvas')
      copy.width = source.width
      copy.height = source.height
      copy.getContext('2d').drawImage(source, 0, 0)
      return copy
    }

    function loadViaImage(url) {
      return new Promise((resolve, reject) => {
        const image = new Image()
        image.decoding = 'async'
        image.onload = () => { resolve(image) }
        image.onerror = () => { reject(new Error('image could not be decoded')) }
        image.src = url
      })
    }

    async function loadBitmap(url) {
      let objectUrl = null
      try {
        const response = await fetch(url, { credentials: 'same-origin' })
        if (!response.ok) throw new Error('HTTP ' + response.status)
        const blob = await response.blob()
        if (typeof createImageBitmap === 'function') return await createImageBitmap(blob)
        objectUrl = URL.createObjectURL(blob)
        return await loadViaImage(objectUrl)
      } catch (error) {
        return await loadViaImage(url)
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl)
      }
    }

    function bitmapSize(bitmap) {
      return {
        width: bitmap.width || bitmap.naturalWidth || 0,
        height: bitmap.height || bitmap.naturalHeight || 0,
      }
    }

    function clamp(value, min, max) {
      return value < min ? min : value > max ? max : value
    }

    function noop() {}

    // ---------- canvas drawing ----------

    function drawOp(ctx, op) {
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = op.color
      ctx.fillStyle = op.color
      ctx.lineWidth = Math.max(1, op.width)
      if (op.kind === 'pen') {
        const points = op.points
        if (points.length === 0) { ctx.restore(); return }
        if (points.length === 1) {
          ctx.beginPath()
          ctx.arc(points[0].x, points[0].y, Math.max(0.7, op.width / 2), 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
          return
        }
        ctx.beginPath()
        ctx.moveTo(points[0].x, points[0].y)
        for (let index = 1; index < points.length; index += 1) {
          ctx.lineTo(points[index].x, points[index].y)
        }
        ctx.stroke()
        ctx.restore()
        return
      }
      if (op.kind === 'line' || op.kind === 'arrow') {
        const a = op.a
        const b = op.b
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
        if (op.kind === 'arrow') {
          const angle = Math.atan2(b.y - a.y, b.x - a.x)
          const head = Math.max(10, op.width * 4)
          ctx.beginPath()
          ctx.moveTo(b.x, b.y)
          ctx.lineTo(b.x - head * Math.cos(angle - Math.PI / 7), b.y - head * Math.sin(angle - Math.PI / 7))
          ctx.moveTo(b.x, b.y)
          ctx.lineTo(b.x - head * Math.cos(angle + Math.PI / 7), b.y - head * Math.sin(angle + Math.PI / 7))
          ctx.stroke()
        }
        ctx.restore()
        return
      }
      if (op.kind === 'ellipse') {
        const rect = rectFromPoints(op.a, op.b)
        ctx.beginPath()
        ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h / 2, Math.max(0.5, rect.w / 2), Math.max(0.5, rect.h / 2), 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
        return
      }
      if (op.kind === 'rect') {
        const rect = rectFromPoints(op.a, op.b)
        ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
        ctx.restore()
        return
      }
      if (op.kind === 'text') {
        ctx.font = '600 ' + op.size + 'px ui-sans-serif, system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
        ctx.textBaseline = 'top'
        ctx.fillText(op.text, op.x, op.y)
        ctx.restore()
        return
      }
      ctx.restore()
    }

    function rectFromPoints(a, b) {
      return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
    }

    function constrainSquare(start, point, shift) {
      if (!shift) return point
      const dx = point.x - start.x
      const dy = point.y - start.y
      const size = Math.max(Math.abs(dx), Math.abs(dy))
      return { x: start.x + (dx < 0 ? -size : size), y: start.y + (dy < 0 ? -size : size) }
    }

    function constrainLine(start, point, shift) {
      if (!shift) return point
      const dx = point.x - start.x
      const dy = point.y - start.y
      const length = Math.hypot(dx, dy)
      if (length < 1) return point
      const step = Math.PI / 4
      const angle = Math.round(Math.atan2(dy, dx) / step) * step
      return { x: start.x + Math.cos(angle) * length, y: start.y + Math.sin(angle) * length }
    }

    function drawCropMask(ctx, width, height, rect) {
      ctx.save()
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.rect(0, 0, width, height)
      if (rect.w > 0 && rect.h > 0) ctx.rect(rect.x, rect.y, rect.w, rect.h)
      ctx.fill('evenodd')
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
      ctx.lineWidth = Math.max(1.5, Math.round(Math.max(width, height) / 700))
      ctx.setLineDash([7, 5])
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
      ctx.restore()
    }

    // ---------- small components ----------

    function Icon(props) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: props.size || 16,
        height: props.size || 16,
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block' },
      }, h('path', {
        d: ICONS[props.name],
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function MenuIcon() {
      return h('span', { className: 'dsh-image-editor-menu-icon' }, h(Icon, { name: 'edit', size: 16 }))
    }

    function EditorOverlay(props) {
      const request = React.useSyncExternalStore(props.editor.subscribe, props.editor.get)
      if (request === null) return null
      return h(Editor, { key: request.seq, request, t: props.t, close: props.editor.close })
    }

    function Editor(props) {
      const { request, t, close } = props
      const [phase, setPhase] = React.useState('loading')
      const [errorText, setErrorText] = React.useState('')
      const [reloadKey, setReloadKey] = React.useState(0)
      const [tool, setTool] = React.useState('pen')
      const [color, setColor] = React.useState(PALETTE[0])
      const [width, setWidth] = React.useState(6)
      const [fontSize, setFontSize] = React.useState(28)
      const [history, setHistory] = React.useState({ index: 0, length: 1 })
      const [notice, setNotice] = React.useState('')
      const [draft, setDraft] = React.useState(null)
      const [crop, setCrop] = React.useState(null)
      const [display, setDisplay] = React.useState({ w: 0, h: 0 })

      const panelRef = React.useRef(null)
      const stageRef = React.useRef(null)
      const wrapRef = React.useRef(null)
      const viewRef = React.useRef(null)
      const committedRef = React.useRef(null)
      const baseRef = React.useRef(null)
      const historyRef = React.useRef({ items: [], index: 0 })
      const opRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const cropDragRef = React.useRef(null)
      const cropRef = React.useRef(null)
      const draftRef = React.useRef(null)
      const noticeTimer = React.useRef(0)
      const displayRef = React.useRef({ w: 0, h: 0 })
      const toolRef = React.useRef(tool)
      const colorRef = React.useRef(color)
      const widthRef = React.useRef(width)
      const fontWeightRef = React.useRef(fontSize)

      toolRef.current = tool
      colorRef.current = color
      widthRef.current = width
      fontWeightRef.current = fontSize
      displayRef.current = display
      draftRef.current = draft
      cropRef.current = crop

      const flash = React.useCallback((text) => {
        setNotice(text)
        if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
        noticeTimer.current = window.setTimeout(() => { setNotice('') }, 2600)
      }, [])

      React.useEffect(() => () => {
        if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
      }, [])

      const paint = React.useCallback(() => {
        const view = viewRef.current
        const committed = committedRef.current
        if (!view || !committed) return
        if (view.width !== committed.width || view.height !== committed.height) {
          view.width = committed.width
          view.height = committed.height
        }
        const ctx = view.getContext('2d')
        ctx.clearRect(0, 0, view.width, view.height)
        ctx.drawImage(committed, 0, 0)
        if (opRef.current) drawOp(ctx, opRef.current)
        const selection = cropDragRef.current || cropRef.current
        if (selection) drawCropMask(ctx, view.width, view.height, selection)
      }, [])

      const measure = React.useCallback(() => {
        const stage = stageRef.current
        const committed = committedRef.current
        if (!stage || !committed) return
        const availableW = Math.max(32, stage.clientWidth - 32)
        const availableH = Math.max(32, stage.clientHeight - 32)
        const scale = Math.min(availableW / committed.width, availableH / committed.height, 4)
        const next = {
          w: Math.max(24, Math.round(committed.width * scale)),
          h: Math.max(24, Math.round(committed.height * scale)),
        }
        displayRef.current = next
        setDisplay(next)
      }, [])

      const syncView = React.useCallback(() => {
        const view = viewRef.current
        const committed = committedRef.current
        if (view && committed) {
          view.width = committed.width
          view.height = committed.height
        }
        measure()
      }, [measure])

      const pushHistory = React.useCallback(() => {
        const committed = committedRef.current
        if (!committed) return
        const state = historyRef.current
        state.items = state.items.slice(0, state.index + 1)
        state.items.push(cloneCanvas(committed))
        if (state.items.length > HISTORY_LIMIT) {
          state.items.splice(0, state.items.length - HISTORY_LIMIT)
        }
        let bytes = 0
        for (const item of state.items) bytes += item.width * item.height * 4
        while (state.items.length > 2 && bytes > HISTORY_BUDGET) {
          const dropped = state.items.shift()
          bytes -= dropped.width * dropped.height * 4
        }
        state.index = state.items.length - 1
        setHistory({ index: state.index, length: state.items.length })
      }, [])

      const restoreSnapshot = React.useCallback((snapshot) => {
        committedRef.current = cloneCanvas(snapshot)
        opRef.current = null
        syncView()
        paint()
      }, [paint, syncView])

      const undo = React.useCallback(() => {
        const state = historyRef.current
        if (state.index <= 0) return
        state.index -= 1
        restoreSnapshot(state.items[state.index])
        setHistory({ index: state.index, length: state.items.length })
      }, [restoreSnapshot])

      const redo = React.useCallback(() => {
        const state = historyRef.current
        if (state.index >= state.items.length - 1) return
        state.index += 1
        restoreSnapshot(state.items[state.index])
        setHistory({ index: state.index, length: state.items.length })
      }, [restoreSnapshot])

      // Load the source image whenever the request or the retry counter changes.
      React.useEffect(() => {
        let cancelled = false
        setPhase('loading')
        setErrorText('')
        loadBitmap(request.url).then((bitmap) => {
          if (cancelled) {
            if (typeof bitmap.close === 'function') bitmap.close()
            return
          }
          const size = bitmapSize(bitmap)
          if (size.width < 1 || size.height < 1) throw new Error('empty image')
          const scale = Math.min(1, MAX_EDGE / Math.max(size.width, size.height))
          const w = Math.max(1, Math.round(size.width * scale))
          const ht = Math.max(1, Math.round(size.height * scale))
          const base = document.createElement('canvas')
          base.width = w
          base.height = ht
          base.getContext('2d').drawImage(bitmap, 0, 0, w, ht)
          if (typeof bitmap.close === 'function') bitmap.close()
          baseRef.current = base
          committedRef.current = cloneCanvas(base)
          historyRef.current = { items: [cloneCanvas(base)], index: 0 }
          opRef.current = null
          cropDragRef.current = null
          setHistory({ index: 0, length: 1 })
          setCrop(null)
          setDraft(null)
          setPhase('ready')
        }).catch((error) => {
          if (cancelled) return
          setPhase('error')
          setErrorText(error && error.message ? String(error.message) : 'load failed')
        })
        return () => { cancelled = true }
      }, [request, reloadKey])

      // Repaint the view canvas after it mounts or the committed image changes.
      React.useLayoutEffect(() => {
        if (phase !== 'ready') return
        syncView()
        paint()
      }, [phase, reloadKey, paint, syncView])

      // Fit the canvas when the stage or the image size changes.
      React.useEffect(() => {
        if (phase !== 'ready') return undefined
        const stage = stageRef.current
        if (!stage || typeof ResizeObserver === 'undefined') {
          measure()
          return undefined
        }
        measure()
        const observer = new ResizeObserver(() => { measure() })
        observer.observe(stage)
        return () => { observer.disconnect() }
      }, [phase, measure])

      // Focus the dialog and keep Escape/Ctrl+Z on the whole window.
      React.useEffect(() => {
        if (panelRef.current) panelRef.current.focus()
        const onKeyDown = (event) => {
          if (event.isComposing) return
          const target = event.target
          if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
          if (event.key === 'Escape') {
            if (draftRef.current) {
              event.preventDefault()
              event.stopPropagation()
              setDraft(null)
              return
            }
            if (cropRef.current) {
              event.preventDefault()
              setCrop(null)
              cropRef.current = null
              paint()
              return
            }
            event.preventDefault()
            close()
            return
          }
          const mod = event.metaKey || event.ctrlKey
          if (!mod) return
          if (event.code === 'KeyZ') {
            event.preventDefault()
            if (event.shiftKey) redo()
            else undo()
            return
          }
          if (event.code === 'KeyY') {
            event.preventDefault()
            redo()
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => { window.removeEventListener('keydown', onKeyDown) }
      }, [close, undo, redo, paint])

      const toImage = (event) => {
        const view = viewRef.current
        const rect = view.getBoundingClientRect()
        const sx = view.width / Math.max(1, rect.width)
        const sy = view.height / Math.max(1, rect.height)
        return {
          x: clamp((event.clientX - rect.left) * sx, 0, view.width),
          y: clamp((event.clientY - rect.top) * sy, 0, view.height),
        }
      }

      const commitOp = (op) => {
        const committed = committedRef.current
        if (!committed) return
        drawOp(committed.getContext('2d'), op)
        pushHistory()
        paint()
      }

      const onPointerDown = (event) => {
        if (phase !== 'ready') return
        if (event.button !== 0) return
        const point = toImage(event)
        const activeTool = toolRef.current
        if (activeTool === 'text') {
          if (draftRef.current) commitText()
          const view = viewRef.current
          const rect = view.getBoundingClientRect()
          const scale = rect.width / Math.max(1, view.width)
          setDraft({ x: point.x, y: point.y, left: point.x * scale, top: point.y * scale, value: '' })
          return
        }
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { id: event.pointerId, start: point }
        if (activeTool === 'crop') {
          cropDragRef.current = { x: point.x, y: point.y, w: 0, h: 0 }
          paint()
          return
        }
        if (activeTool === 'pen') {
          opRef.current = { kind: 'pen', color: colorRef.current, width: widthRef.current, points: [point] }
        } else {
          opRef.current = { kind: activeTool, a: point, b: point, color: colorRef.current, width: widthRef.current }
        }
        paint()
      }

      const onPointerMove = (event) => {
        const drag = dragRef.current
        if (!drag || drag.id !== event.pointerId) return
        const point = toImage(event)
        if (toolRef.current === 'crop') {
          const start = drag.start
          cropDragRef.current = {
            x: Math.min(start.x, point.x),
            y: Math.min(start.y, point.y),
            w: Math.abs(point.x - start.x),
            h: Math.abs(point.y - start.y),
          }
          paint()
          return
        }
        const op = opRef.current
        if (!op) return
        if (op.kind === 'pen') {
          op.points.push(point)
        } else if (op.kind === 'line' || op.kind === 'arrow') {
          op.b = constrainLine(op.a, point, event.shiftKey)
        } else {
          op.b = constrainSquare(op.a, point, event.shiftKey)
        }
        paint()
      }

      const finishPointer = (event) => {
        const drag = dragRef.current
        if (!drag || drag.id !== event.pointerId) return
        dragRef.current = null
        if (toolRef.current === 'crop') {
          const selection = cropDragRef.current
          cropDragRef.current = null
          if (!selection || selection.w < 6 || selection.h < 6) {
            setCrop(null)
            paint()
            return
          }
          setCrop(selection)
          paint()
          return
        }
        const op = opRef.current
        opRef.current = null
        if (!op) return
        if (op.kind !== 'pen' && Math.abs(op.b.x - op.a.x) < 2 && Math.abs(op.b.y - op.a.y) < 2) {
          paint()
          return
        }
        commitOp(op)
      }

      const commitText = () => {
        const pending = draftRef.current
        draftRef.current = null
        setDraft(null)
        if (!pending || pending.value.trim() === '') return
        commitOp({
          kind: 'text',
          x: pending.x,
          y: pending.y,
          text: pending.value,
          color: colorRef.current,
          size: fontWeightRef.current,
        })
      }

      const applyCrop = () => {
        const selection = cropRef.current
        const committed = committedRef.current
        if (!selection || !committed) return
        const x = Math.round(clamp(selection.x, 0, committed.width - 1))
        const y = Math.round(clamp(selection.y, 0, committed.height - 1))
        const w = Math.round(clamp(selection.w, 1, committed.width - x))
        const h = Math.round(clamp(selection.h, 1, committed.height - y))
        const next = document.createElement('canvas')
        next.width = w
        next.height = h
        next.getContext('2d').drawImage(committed, x, y, w, h, 0, 0, w, h)
        committedRef.current = next
        setCrop(null)
        cropRef.current = null
        cropDragRef.current = null
        opRef.current = null
        pushHistory()
        syncView()
        paint()
        setTool('pen')
      }

      const reset = () => {
        const base = baseRef.current
        if (!base) return
        committedRef.current = cloneCanvas(base)
        opRef.current = null
        cropDragRef.current = null
        setCrop(null)
        setDraft(null)
        historyRef.current = { items: [cloneCanvas(base)], index: 0 }
        setHistory({ index: 0, length: 1 })
        syncView()
        paint()
        flash(t('notice.resetDone'))
      }

      const withBlob = (callback) => {
        const committed = committedRef.current
        if (!committed) return
        try {
          committed.toBlob((blob) => {
            if (!blob) { flash(t('notice.exportFailed')); return }
            callback(blob)
          }, 'image/png')
        } catch (error) {
          if (error && error.name === 'SecurityError') flash(t('notice.crossOrigin'))
          else flash(t('notice.exportFailed'))
        }
      }

      const download = () => {
        withBlob((blob) => {
          const url = URL.createObjectURL(blob)
          const anchor = document.createElement('a')
          anchor.href = url
          anchor.download = requestedFileName()
          anchor.rel = 'noopener'
          anchor.click()
          window.setTimeout(() => { URL.revokeObjectURL(url) }, 20000)
          flash(t('notice.downloaded'))
        })
      }

      const requestedFileName = () => {
        const raw = String(request.name || 'image').replace(/\.[a-z0-9]{2,5}$/i, '')
        const safe = raw.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '')
        return (safe || 'image') + '-edited.png'
      }

      const copyImage = () => {
        if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
          flash(t('notice.copyFailed'))
          return
        }
        withBlob((blob) => {
          navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => {
            flash(t('notice.copied'))
          }).catch(() => {
            flash(t('notice.copyFailed'))
          })
        })
      }

      const hint = phase !== 'ready'
        ? ''
        : crop
          ? t('hint.cropReady')
          : t('hint.' + tool)

      const textScale = committedRef.current ? display.w / committedRef.current.width : 1
      const textInputStyle = {
        left: draft ? draft.left + 'px' : '0px',
        top: draft ? draft.top + 'px' : '0px',
        color,
        fontSize: Math.max(12, fontSize * (isFinite(textScale) ? textScale : 1)) + 'px',
        fontFamily: 'ui-sans-serif, system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        fontWeight: 600,
      }

      const canUndo = history.index > 0
      const canRedo = history.index < history.length - 1

      return h('div', {
        className: 'dsh-image-editor',
        onMouseDown: (event) => { if (event.target === event.currentTarget) close() },
      }, h('style', { key: 'style' }, CSS), h('div', {
        ref: panelRef,
        className: 'dsh-image-editor-panel',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('editor.title'),
        tabIndex: -1,
        onMouseDown: (event) => { event.stopPropagation() },
      }, [
        h('header', { key: 'header', className: 'dsh-image-editor-header' }, [
          h('div', { key: 'heading', className: 'dsh-image-editor-heading' }, [
            h('span', { key: 'icon', className: 'dsh-image-editor-heading-icon' }, h(Icon, { name: 'edit', size: 18 })),
            h('span', { key: 'title' }, t('editor.title')),
            request.name ? h('span', { key: 'name', className: 'dsh-image-editor-name', title: request.name }, request.name) : null,
          ]),
          h('div', { key: 'actions', className: 'dsh-image-editor-actions' }, [
            h('button', { key: 'reset', type: 'button', className: 'dsh-image-editor-btn', disabled: phase !== 'ready', onClick: reset }, [
              h(Icon, { key: 'i', name: 'reset', size: 14 }), t('action.reset'),
            ]),
            h('button', { key: 'copy', type: 'button', className: 'dsh-image-editor-btn', disabled: phase !== 'ready', onClick: copyImage }, [
              h(Icon, { key: 'i', name: 'copy', size: 14 }), t('action.copy'),
            ]),
            h('button', { key: 'download', type: 'button', className: 'dsh-image-editor-btn dsh-image-editor-btn--primary', disabled: phase !== 'ready', onClick: download }, [
              h(Icon, { key: 'i', name: 'download', size: 14 }), t('action.download'),
            ]),
            h('button', {
              key: 'close',
              type: 'button',
              className: 'dsh-image-editor-btn dsh-image-editor-btn--icon',
              title: t('editor.close'),
              'aria-label': t('editor.close'),
              onClick: close,
            }, h(Icon, { name: 'close', size: 14 })),
          ]),
        ]),
        h('div', { key: 'body', className: 'dsh-image-editor-body' }, [
          h('aside', { key: 'toolbar', className: 'dsh-image-editor-toolbar' }, [
            h('div', { key: 'tools', className: 'dsh-image-editor-grid' }, TOOLS.map((item) => h('button', {
              key: item.id,
              type: 'button',
              className: 'dsh-image-editor-tool' + (tool === item.id ? ' dsh-image-editor-tool--active' : ''),
              'aria-pressed': tool === item.id,
              disabled: phase !== 'ready',
              onClick: () => {
                if (draftRef.current) commitText()
                if (item.id !== 'crop') { setCrop(null); cropRef.current = null }
                setTool(item.id)
                paint()
              },
            }, [h(Icon, { key: 'i', name: item.icon, size: 18 }), h('span', { key: 'l' }, t(item.label))]))),
            h('div', { key: 'color-section', className: 'dsh-image-editor-section' }, [
              h('span', { key: 'label', className: 'dsh-image-editor-section-label' }, t('tool.color')),
              h('div', { key: 'swatches', className: 'dsh-image-editor-swatches' }, PALETTE.map((value) => h('button', {
                key: value,
                type: 'button',
                className: 'dsh-image-editor-swatch' + (color === value ? ' dsh-image-editor-swatch--active' : ''),
                style: { backgroundColor: value },
                title: value,
                'aria-label': value,
                onClick: () => { setColor(value) },
              }))),
              h('input', {
                key: 'custom',
                type: 'color',
                className: 'dsh-image-editor-color',
                value: color,
                title: t('tool.customColor'),
                'aria-label': t('tool.customColor'),
                onChange: (event) => { setColor(event.target.value) },
              }),
            ]),
            h('div', { key: 'width-section', className: 'dsh-image-editor-section' }, [
              h('span', { key: 'label', className: 'dsh-image-editor-section-label' }, t('tool.width')),
              h('div', { key: 'row', className: 'dsh-image-editor-row' }, [
                h('input', {
                  key: 'range',
                  type: 'range',
                  min: 2,
                  max: 30,
                  step: 1,
                  value: width,
                  className: 'dsh-image-editor-range',
                  'aria-label': t('tool.width'),
                  onChange: (event) => { setWidth(Number(event.target.value)) },
                }),
                h('span', { key: 'value', className: 'dsh-image-editor-row-value' }, String(width)),
              ]),
            ]),
            tool === 'text' ? h('div', { key: 'font-section', className: 'dsh-image-editor-section' }, [
              h('span', { key: 'label', className: 'dsh-image-editor-section-label' }, t('tool.fontSize')),
              h('div', { key: 'row', className: 'dsh-image-editor-row' }, [
                h('input', {
                  key: 'range',
                  type: 'range',
                  min: 14,
                  max: 72,
                  step: 2,
                  value: fontSize,
                  className: 'dsh-image-editor-range',
                  'aria-label': t('tool.fontSize'),
                  onChange: (event) => { setFontSize(Number(event.target.value)) },
                }),
                h('span', { key: 'value', className: 'dsh-image-editor-row-value' }, String(fontSize)),
              ]),
            ]) : null,
            h('div', { key: 'history', className: 'dsh-image-editor-history' }, [
              h('button', {
                key: 'undo',
                type: 'button',
                className: 'dsh-image-editor-btn',
                title: t('tool.undo'),
                disabled: !canUndo,
                onClick: undo,
              }, [h(Icon, { key: 'i', name: 'undo', size: 14 }), t('tool.undo')]),
              h('button', {
                key: 'redo',
                type: 'button',
                className: 'dsh-image-editor-btn',
                title: t('tool.redo'),
                disabled: !canRedo,
                onClick: redo,
              }, [h(Icon, { key: 'i', name: 'redo', size: 14 }), t('tool.redo')]),
            ]),
          ]),
          h('main', { key: 'stage', ref: stageRef, className: 'dsh-image-editor-stage' }, [
            phase === 'ready' ? h('div', {
              key: 'wrap',
              ref: wrapRef,
              className: 'dsh-image-editor-canvaswrap',
              style: { width: display.w + 'px', height: display.h + 'px' },
            }, [
              h('canvas', {
                key: 'canvas',
                ref: (node) => {
                  viewRef.current = node
                  const committed = committedRef.current
                  if (!node || !committed) return
                  if (node.width !== committed.width || node.height !== committed.height) {
                    node.width = committed.width
                    node.height = committed.height
                    paint()
                  }
                },
                className: 'dsh-image-editor-canvas',
                onPointerDown,
                onPointerMove,
                onPointerUp: finishPointer,
                onPointerCancel: finishPointer,
                onLostPointerCapture: finishPointer,
              }),
              draft ? h('input', {
                key: 'draft',
                className: 'dsh-image-editor-textinput',
                style: textInputStyle,
                value: draft.value,
                autoFocus: true,
                placeholder: '',
                spellCheck: false,
                onChange: (event) => { setDraft({ ...draft, value: event.target.value }) },
                onKeyDown: (event) => {
                  const composing = event.nativeEvent && (event.nativeEvent.isComposing || event.keyCode === 229)
                  if (composing) return
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    commitText()
                  } else if (event.key === 'Escape') {
                    event.preventDefault()
                    event.stopPropagation()
                    draftRef.current = null
                    setDraft(null)
                  }
                },
                onBlur: () => { if (draftRef.current) commitText() },
              }) : null,
            ]) : null,
            phase === 'loading' ? h('div', { key: 'loading', className: 'dsh-image-editor-overlay' }, [
              h('div', { key: 'spin', className: 'dsh-image-editor-spinner' }),
              h('span', { key: 'text' }, t('editor.loading')),
            ]) : null,
            phase === 'error' ? h('div', { key: 'error', className: 'dsh-image-editor-overlay dsh-image-editor-overlay--error' }, [
              h('span', { key: 'title', className: 'dsh-image-editor-error-title' }, t('editor.loadFailed')),
              h('span', { key: 'hint', className: 'dsh-image-editor-error-hint' }, t('editor.loadFailedHint') + ' ' + errorText),
              h('button', {
                key: 'retry',
                type: 'button',
                className: 'dsh-image-editor-btn',
                onClick: () => { setReloadKey((value) => value + 1) },
              }, t('editor.retry')),
            ]) : null,
            crop ? h('div', { key: 'cropbar', className: 'dsh-image-editor-cropbar' }, [
              h('button', { key: 'apply', type: 'button', className: 'dsh-image-editor-btn dsh-image-editor-btn--primary', onClick: applyCrop }, t('crop.apply')),
              h('button', {
                key: 'cancel',
                type: 'button',
                className: 'dsh-image-editor-btn',
                onClick: () => { setCrop(null); cropRef.current = null; paint() },
              }, t('crop.cancel')),
            ]) : null,
          ]),
        ]),
        h('footer', { key: 'footer', className: 'dsh-image-editor-footer' }, [
          h('span', { key: 'hint', className: notice ? 'dsh-image-editor-notice' : null }, notice || hint),
          phase === 'ready' ? h('span', { key: 'meta', className: 'dsh-image-editor-meta' }, t('status.size', {
            w: committedRef.current ? committedRef.current.width : 0,
            h: committedRef.current ? committedRef.current.height : 0,
          })) : null,
        ]),
      ]))
    }

    return {
      inject: ['slots', 'locale', 'contextMenus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('imageEditor', { zh, en }), 'image editor: locale')
        const t = ctx.locale.bind('imageEditor')

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: 'imageEditor.edit',
        }, MenuIcon))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'image-editor',
          order: 30,
          locale: 'imageEditor',
          inject: () => ({ editor, t }),
        }, EditorOverlay))

        ctx.effect(() => ctx.contextMenus.register({
          id: 'image-editor.edit',
          target: 'image',
          order: 150,
          resolve(target) {
            return [{
              id: 'image-editor.edit',
              label: t('action.edit'),
              icon: { key: 'imageEditor.edit' },
              run: () => {
                editor.open({ url: target.url, name: target.name, mediaType: target.mediaType })
              },
            }]
          },
        }), 'image editor: menu contribution')
      },
    }
  },
})
