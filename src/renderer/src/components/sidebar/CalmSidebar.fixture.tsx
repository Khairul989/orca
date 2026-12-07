import React, { useRef } from 'react'
import { useAppStore } from '@/store'
import type { VirtualizedScrollAnchor } from '@/lib/list-interaction/virtualized-scrolling/useVirtualizedScrollAnchor'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { stubBots } from '../../component-fixtures/fixture-bots'
import { getDefaultSettings } from '../../../../shared/orca-profiles/constants'
import type { Repo } from '../../../../shared/repository/repo-types'
import { DEFAULT_WORKTREE_CARD_PROPERTIES } from '../../../../shared/worktree/row-display/card-properties'
import { worktreeWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { getWorktreeLineageGroupKey } from '../../../../shared/sidebar-list/sections/group-keys'
import type { Worktree } from '../../../../shared/worktree/types'
import type { WorktreeLineage } from '../../../../shared/worktree/lineage-types'
import { ConfirmationDialogProvider } from '../dismiss/confirmation/confirmation-dialog'
import WorktreeList from './worktree-list/listing/WorktreeList'
import {
  FIXTURE_REPO,
  MINUTE,
  seedWorkspaces,
  type WorkspaceSeed
} from './worktree-card-slot-fixture-seeds'

/** A project-grouped list with nested helpers and every common status: the sidebar redesign's baseline. */
const now = Date.now()

const ORCA_SEEDS: WorkspaceSeed[] = [
  { id: 'audit', name: 'dependency-audit', agents: [], lastActivityMinutesAgo: 1 },
  {
    id: 'lockfile',
    name: 'update-lockfile',
    agents: [{ agentType: 'claude', state: 'working', minutesAgo: 1, message: 'Bumping pnpm' }],
    lastActivityMinutesAgo: 1
  },
  {
    id: 'approve',
    name: 'approve-install',
    agents: [{ agentType: 'codex', state: 'waiting', minutesAgo: 1 }],
    lastActivityMinutesAgo: 1
  },
  {
    id: 'checks',
    name: 'verify-checks',
    agents: [
      { agentType: 'claude', state: 'done', minutesAgo: 30, unread: true, message: 'All green' }
    ]
  },
  { id: 'results', name: 'collect-results', agents: [] },
  {
    id: 'lint',
    name: 'lint-workspace',
    agents: [{ agentType: 'codex', state: 'done', minutesAgo: 30, failed: true }]
  },
  { id: 'notes', name: 'release-notes', agents: [], pr: { number: 412, state: 'open' } },
  { id: 'main', name: 'main', agents: [], lastActivityMinutesAgo: 2 * 24 * 60 }
]

const HERDR: Repo = {
  id: 'repo-herdr',
  path: '/repo/herdr',
  displayName: 'herdr',
  badgeColor: '#60a5fa',
  addedAt: 1
}

function herdrWorktree(name: string, minutesAgo: number): Worktree {
  return {
    id: `herdr-${name}`,
    repoId: HERDR.id,
    path: `/repo/herdr/${name}`,
    displayName: name,
    branch: `user/${name}`,
    head: 'def456',
    isBare: false,
    isMainWorktree: false,
    comment: '',
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: now - minutesAgo * MINUTE,
    hostId: 'local'
  }
}

const PARENT_OF: Record<string, string> = {
  lockfile: 'audit',
  notes: 'audit',
  approve: 'lockfile',
  checks: 'lockfile',
  lint: 'lockfile',
  results: 'checks'
}

function lineage(): Record<string, WorktreeLineage> {
  return Object.fromEntries(
    Object.entries(PARENT_OF).map(([child, parent]) => [
      child,
      {
        worktreeId: child,
        worktreeInstanceId: `inst-${child}`,
        parentWorktreeId: parent,
        parentWorktreeInstanceId: `inst-${parent}`,
        origin: 'orchestration' as const,
        capture: { source: 'orchestration-context' as const, confidence: 'explicit' as const },
        createdAt: 1
      }
    ])
  )
}

function ProjectList(): React.JSX.Element {
  const scrollOffsetRef = useRef(0)
  const scrollAnchorRef = useRef<VirtualizedScrollAnchor>(null)
  return (
    <ConfirmationDialogProvider>
      <div
        data-sidebar-window=""
        className="flex flex-col overflow-hidden bg-worktree-sidebar text-worktree-sidebar-foreground"
        style={{ height: 620 }}
      >
        <WorktreeList scrollOffsetRef={scrollOffsetRef} scrollAnchorRef={scrollAnchorRef} />
      </div>
    </ConfirmationDialogProvider>
  )
}

function calmFixture(collapsed: string[] = [], activeId = 'lockfile') {
  return defineFixture({
    width: 300,
    setup: () => {
      stubBots([])
      useAppStore.setState({ settings: getDefaultSettings('/home/fixture') })
      seedWorkspaces(ORCA_SEEDS, now)
      useAppStore.setState((state) => ({
        repos: [...state.repos.filter((repo) => repo.id !== HERDR.id), HERDR],
        worktreesByRepo: {
          ...state.worktreesByRepo,
          [FIXTURE_REPO.id]: (state.worktreesByRepo[FIXTURE_REPO.id] ?? []).map((worktree) => ({
            ...worktree,
            hostId: 'local' as const,
            instanceId: `inst-${worktree.id}`
          })),
          [HERDR.id]: [herdrWorktree('pane-split', 4), herdrWorktree('sync-upstream', 90)]
        },
        worktreeLineageById: lineage(),
        worktreeCardProperties: DEFAULT_WORKTREE_CARD_PROPERTIES,
        activeWorktreeId: activeId,
        activeWorkspaceKey: worktreeWorkspaceKey(activeId),
        activeWorkspaceExecutionHostId: 'local' as const,
        collapsedGroups: new Set(collapsed)
      }))
    },
    render: () => <ProjectList />
  })
}

export const expanded = calmFixture()
export const helpersCollapsed = calmFixture([
  getWorktreeLineageGroupKey({ id: 'audit', hostId: 'local' })
])
export const activeParent = calmFixture([], 'audit')
