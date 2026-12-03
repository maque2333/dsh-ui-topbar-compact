/**
 * dsh-ui-topbar-compact — client plugin (DSH 0.2.x).
 *
 * Reshapes the Session top bar (`conversation.header` → the Session-specific
 * `conversation.session.header` slot) into ONE compact line:
 *
 *   header
 *   ├── div.headerLeading                  <- untouched (macOS window controls etc.)
 *   └── div[data-slot=conversation.session.header]   (display: contents anchor)
 *       ├── div.titleRow                   <- display: contents
 *       │   ├── div.titleCluster  (crumbs) <- order 0, flex: 1
 *       │   ├── div.headerUtilities        <- order 2
 *       │   └── div.headerCorner           <- order 2
 *       └── div.tabs                       <- order 1
 *           └── div[role=tablist]          <- segmented pill
 *
 * Anchors are the slot attributes, the ARIA state the official components
 * already publish (`role="tablist"`, `role="tab"`, `aria-selected`), and
 * positional structure. No hashed CSS-module class name is referenced.
 *
 * Two additions go beyond the styling:
 *
 *   1. The official view-tab row folds extra views into a "more views" menu
 *      once the bar gets narrow (its visible-tab budget is derived from the
 *      row's measured width). This plugin keeps both base views mounted but,
 *      only when the title cluster would be squeezed by the two-pill layout,
 *      shows the ACTIVE view as one pill; clicking it switches to the other
 *      mounted view, so 对话 → 轨迹 → 对话 works with one button. When the
 *      title fits beside both pills, both stay visible. The decision is
 *      measured from the real title and control widths in JS, not from a
 *      fixed viewport or container threshold.
 *
 *   2. On macOS the whole header is the official window-drag region, but the
 *      title text and the workspace badge opt out (text selection / context
 *      menu affordances), leaving only thin gaps to grab. The compact title
 *      row is made an explicit drag handle; real controls stay no-drag.
 *
 * The compact rules are scoped with `:has([role="tablist"])`, so a blank
 * Session (which renders no view tabs) keeps the official `headerBlank`
 * layout and never grows a ghost bar above the hero composer.
 *
 * @module dsh-ui-topbar-compact/client
 */

const VERSION = '0.4.1'

/**
 * The mounted view tabs inside a `[role="tablist"]`.
 *
 * @param {Element} tablist
 * @returns {HTMLElement[]}
 */
function viewTabsOf(tablist) {
  return Array.from(tablist.children).filter(
    child => child.getAttribute('role') === 'tab',
  )
}

/**
 * In the narrow single-pill mode the only visible tab is the active one, so a
 * click on it means "switch to the other view". Wide bars show both tabs and
 * keep the official per-tab behaviour. The mounted (hidden) tab is a real
 * React button, so clicking it performs the switch through the official code;
 * this plugin never reaches into the React store.
 *
 * @param {MouseEvent} event
 */
function onViewTabClick(event) {
  const target = event.target
  if (!(target instanceof Element)) return
  const tab = target.closest('[role="tablist"] > [role="tab"]')
  if (tab === null || tab.getAttribute('aria-selected') !== 'true') return
  const tablist = tab.parentElement
  if (tablist === null || tablist.getAttribute('role') !== 'tablist') return
  const tabs = viewTabsOf(tablist)
  if (tabs.length < 2) return
  const others = tabs.filter(other => other !== tab)
  // Wide bar: at least one other tab is on screen, so the click is native.
  if (others.some(other => other.getClientRects().length > 0)) return
  event.preventDefault()
  event.stopPropagation()
  const next = others[0]
  next.click()
  // The clicked button becomes display: none after the switch; keep keyboard
  // focus on the now-visible pill instead of dropping it to <body>.
  setTimeout(() => {
    const active = viewTabsOf(tablist).find(
      candidate => candidate.getAttribute('aria-selected') === 'true',
    )
    active?.focus?.({ preventScroll: true })
  }, 0)
}

/** Package-owned stylesheet, injected into <head> and removed on dispose. */
const CSS = `
  /* ---- 1. One compact line (native: 76px title row + tab row) ---- */
  header:has([data-slot="conversation.session.header"] [role="tablist"]) {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 0;
    /* The official header keeps its window-chrome clearance on the dissolved
       title row; this one-line version must carry that clearance itself.
       Under [data-sidebar-collapsed] the frame publishes 160px on macOS
       (84px while fullscreen); the 20px fallback is the expanded sidebar. */
    padding: 6px 28px 6px max(20px, var(--dsh-frame-leading-clearance, 20px));
    border-bottom-color: color-mix(in srgb, var(--dsw-alias-border-l3) 50%, transparent);
  }

  /* The slot anchor is already display: contents; keep it layout-neutral. */
  [data-slot="conversation.session.header"] {
    display: contents;
  }

  /* ---- 2. Dissolve the title row so its children join the header line ---- */
  [data-slot="conversation.session.header"] > div:first-child {
    display: contents;
  }

  /* ---- 3. Reading order: title | view pill | utilities | corner ---- */
  [data-slot="conversation.session.header"] > div:first-child > div:first-child {
    order: 0;
    flex: 1;
    min-width: 0;
  }

  [data-slot="conversation.session.header"] > div:first-child > div:not(:first-child) {
    order: 2;
    margin-left: 0;
  }

  /* ---- 4. The tabs row becomes a segmented pill, before the utilities ---- */
  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) {
    order: 1;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 2px;
    width: auto;
    min-width: 0;
    /* The official row derives its visible-tab budget from its own
       clientWidth: floor((width - 48) / 120). 288px keeps the two base
       views mounted ("Chat" / "Trajectory"). Padding contributes to
       clientWidth but the equal negative margin takes the same length back
       out of the flex line, so the row still occupies only the pill's width;
       its transparent border box simply overlays the title area. This keeps
       both tabs in the DOM for the narrow single-pill toggle below. */
    box-sizing: content-box;
    padding: 0 0 0 288px;
    margin: 0 0 0 -288px;
    background: transparent;
    border: none;
    flex-wrap: nowrap;
    /* The overlaid 288px must not block title drag or title clicks. */
    pointer-events: none;
  }

  /* Delete the native "more session views" launcher (the trailing anchor in
     the tab row). Its menu is the plugin-management entry ("browse more
     plugins" / "create your plugin"), which duplicated the "more actions"
     ellipsis beside it. The compact bar keeps exactly one ellipsis: the
     session actions menu in the header utilities. */
  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) > span {
    display: none;
  }

  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] {
    pointer-events: auto;
    flex: none;
    flex-wrap: nowrap;
    align-items: center;
    gap: 2px;
    min-height: 0;
    padding: 2px;
    background: var(--dsw-alias-bg-layer-1);
    border: 1px solid var(--dsw-alias-border-l2);
    border-radius: 999px;
  }

  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] > button {
    min-height: 0;
    height: auto;
    margin: 0;
    padding: 3px 10px;
    font-size: 12px;
    line-height: 16px;
    border-radius: 999px;
    transition: background 0.12s ease, color 0.12s ease;
  }

  /* The underline indicator is replaced by the pill fill. */
  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] > button::after {
    content: none;
  }

  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] > button:hover:not([aria-selected="true"]) {
    background: var(--dsw-alias-interactive-bg-hover);
  }

  header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] > button[aria-selected="true"] {
    background: var(--dsw-alias-interactive-bg-hover-solid);
    color: var(--dsw-alias-label-primary);
  }

  /* ---- 5. Narrow bar: one pill that toggles between the mounted views ---- */
  /* JS adds [data-dsh-tc-narrow] only when the two-pill layout would squeeze
     the title cluster; see syncNarrowMode(). */
    header[data-dsh-tc-narrow]:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] > button[role="tab"][aria-selected="false"] {
      display: none;
    }

    /* If the active view lives in the hidden "more views" menu, there is no
       selected tab on screen; fall back to the first mounted view so the
       single pill never disappears. */
    header[data-dsh-tc-narrow]:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"]:not(:has(> button[role="tab"][aria-selected="true"])) > button[role="tab"]:first-child {
      display: block;
    }

  /* ---- 6. Align the desktop window controls with the compact line ---- */
  /* The desktop shell seats the sidebar toggle and the new-session button at
     top: 11px, tuned for the native 76px header (title row centre 25px). The
     compact bar puts its content centre at 20px, so those two buttons sat 5px
     low. 28px buttons at top: 6px share the title/pill/action centre. */
  html[data-platform="darwin"] body:has([data-slot="conversation.session.header"] [role="tablist"]) [data-shell-leading="true"] {
    top: 6px;
  }

  /* ---- 7. Make the centre of the bar drag the window ---- */
  /* The header itself is already the official drag region, but the title text
     and the workspace badge opt out of dragging (selection + context menu),
     leaving only narrow gaps to grab. The title row becomes the explicit
     drag handle. Interactive descendants keep their no-drag rules. */
  html[data-platform="darwin"] header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:first-child,
  html[data-platform="darwin"] header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:first-child > div:first-child,
  html[data-platform="darwin"] header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:first-child > div:first-child > *,
  /* The current Session title is focusable (its context menu), so the shell
     marks it no-drag by default. Override just that last crumb: ancestor
     crumbs stay navigable and the breadcrumb context menu keeps working. */
  html[data-platform="darwin"] header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:first-child > div:first-child > nav > span:last-child {
    -webkit-app-region: drag;
    user-select: none;
  }

  @media (prefers-reduced-motion: reduce) {
    header:has([data-slot="conversation.session.header"] [role="tablist"]) > [data-slot="conversation.session.header"] > div:nth-child(2) [role="tablist"] > button {
      transition: none;
    }
  }
`

/** Attribute that switches the bar to the single-pill fallback. */
const NARROW_ATTR = 'data-dsh-tc-narrow'

/** The mounted conversation header, or undefined when no Session header exists. */
function conversationHeader() {
  const slot = document.querySelector('[data-slot="conversation.session.header"]')
  return slot instanceof HTMLElement ? slot.closest('header') ?? undefined : undefined
}

/**
 * Use the two-pill layout unless the title cluster's own content cannot fit
 * beside the tabs and utilities. The fallback attribute is removed for one
 * synchronous layout read, so this sees the wide layout without painting it;
 * callers run inside requestAnimationFrame, before the next paint.
 *
 * @param {HTMLElement} header
 */
function syncNarrowMode(header) {
  const slot = header.querySelector('[data-slot="conversation.session.header"]')
  const tablist = slot?.querySelector('[role="tablist"]')
  const titleCluster = slot?.children[0]?.children[0]
  if (tablist == null || titleCluster == null) {
    header.removeAttribute(NARROW_ATTR)
    return
  }

  header.removeAttribute(NARROW_ATTR)
  const actual = titleCluster.getBoundingClientRect().width
  const inlineFlex = titleCluster.style.flex
  const inlineWidth = titleCluster.style.width
  titleCluster.style.flex = 'none'
  titleCluster.style.width = 'max-content'
  const needed = titleCluster.getBoundingClientRect().width
  titleCluster.style.flex = inlineFlex
  titleCluster.style.width = inlineWidth
  // A few pixels of ellipsis are not worth hiding a whole view pill; the
  // fallback is for a title that is materially squeezed by the second pill.
  if (needed - actual > 16) header.setAttribute(NARROW_ATTR, '')
}

/**
 * Client plugin body: inject the stylesheet, own its lifecycle, and add the
 * narrow-bar single-pill toggle behaviour.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx - client context.
 */
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === 'undefined') return
    const tag = document.createElement('style')
    tag.dataset.plugin = 'dsh-ui-topbar-compact'
    tag.dataset.version = VERSION
    tag.textContent = CSS
    document.head.appendChild(tag)
    return () => {
      tag.remove()
    }
  }, 'dsh-ui-topbar-compact: styles')

  ctx.effect(() => {
    if (typeof document === 'undefined') return
    document.addEventListener('click', onViewTabClick, true)
    return () => {
      document.removeEventListener('click', onViewTabClick, true)
    }
  }, 'dsh-ui-topbar-compact: view toggle')

  ctx.effect(() => {
    if (typeof document === 'undefined') return
    let header
    let resizeObserver
    let frame = 0
    let stopped = false

    const schedule = () => {
      if (stopped || frame !== 0) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (stopped) return
        const next = conversationHeader()
        if (next !== header) {
          resizeObserver?.disconnect()
          header = next
          if (header !== undefined) {
            resizeObserver = new ResizeObserver(schedule)
            resizeObserver.observe(header)
          }
        }
        if (header !== undefined) syncNarrowMode(header)
      })
    }

    const observer = new MutationObserver((records) => {
      if (header === undefined) {
        schedule()
        return
      }
      for (const record of records) {
        if (header.contains(record.target)) {
          schedule()
          return
        }
        if (record.type !== 'childList') continue
        for (const node of record.removedNodes) {
          if (node === header || (node instanceof Element && node.contains(header))) {
            schedule()
            return
          }
        }
        for (const node of record.addedNodes) {
          if (node instanceof Element && node.querySelector('[data-slot="conversation.session.header"]') !== null) {
            schedule()
            return
          }
        }
      }
    })

    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    schedule()
    const onWindowResize = () => schedule()
    window.addEventListener('resize', onWindowResize)
    document.fonts?.ready?.then(schedule).catch(() => {})
    return () => {
      stopped = true
      observer.disconnect()
      resizeObserver?.disconnect()
      window.removeEventListener('resize', onWindowResize)
      if (frame !== 0) cancelAnimationFrame(frame)
      frame = 0
      if (header !== undefined) header.removeAttribute(NARROW_ATTR)
    }
  }, 'dsh-ui-topbar-compact: responsive pill')
}

// Self-register with the DSH client module loader. The `id` must match the
// package name, and `factory` returns the Cordis plugin shape `{ apply }`.
// This is the same wire format the official client bundles use.
window.__ModuleLoader__.load({
  id: 'dsh-ui-topbar-compact',
  factory: () => ({ apply }),
})
