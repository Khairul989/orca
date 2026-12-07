import React from 'react'
import type { VirtualItem } from '@tanstack/react-virtual'
import { getVirtualRowTransform, shouldUseHeaderTopSpacing } from '../viewport/virtual-rows'
import type { RenderRow } from '../listing/render-row'
import './sidebar-calm.css'

const HEADER_TOP_SPACING = 4

type TrayContext = {
  enabled: boolean
  renderRows: readonly RenderRow[]
  firstHeaderIndex: number
}

type TraySpan = { first: VirtualItem; last: VirtualItem; fromHeader: boolean }

function isHeaderRow(row: RenderRow | undefined): boolean {
  return row?.type === 'header' || row?.type === 'host-header'
}

/** Groups the visible rows into one span per project section, header included. */
function collectTraySpans(ctx: TrayContext, virtualItems: readonly VirtualItem[]): TraySpan[] {
  const spans: TraySpan[] = []
  let current: TraySpan | null = null
  for (const vItem of virtualItems) {
    const row = ctx.renderRows[vItem.index]
    if (isHeaderRow(row)) {
      if (current) {
        spans.push(current)
      }
      current = row?.type === 'header' ? { first: vItem, last: vItem, fromHeader: true } : null
      continue
    }
    if (current) {
      current.last = vItem
    } else {
      current = { first: vItem, last: vItem, fromHeader: false }
    }
  }
  if (current) {
    spans.push(current)
  }
  return spans
}

/** Paints a soft tray behind each project section so the group reads as one block (calm look only). */
export function renderSectionTrayBackdrops(
  ctx: TrayContext,
  virtualItems: readonly VirtualItem[]
): React.JSX.Element[] | null {
  if (!ctx.enabled || virtualItems.length === 0) {
    return null
  }
  return collectTraySpans(ctx, virtualItems).map(({ first, last, fromHeader }) => {
    const spaced =
      fromHeader &&
      shouldUseHeaderTopSpacing({
        rows: ctx.renderRows,
        index: first.index,
        firstHeaderIndex: ctx.firstHeaderIndex
      })
    const top = first.start + (spaced ? HEADER_TOP_SPACING : 0)
    return (
      <div
        key={`section-tray:${first.key}`}
        aria-hidden="true"
        data-worktree-section-tray={fromHeader ? '' : 'continued'}
        className="pointer-events-none absolute left-1 right-0 top-0"
        style={{
          height: Math.max(0, last.end - top),
          transform: getVirtualRowTransform(top)
        }}
      />
    )
  })
}
