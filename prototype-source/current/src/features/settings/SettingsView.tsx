import React, { useState } from 'react';
import {
  Archive,
  Download,
  Lock,
  Shield,
  Trash2,
  WifiOff,
  ZapOff,
} from 'lucide-react';
import type {
  AuthSession,
  AutonomyMode,
  MainRoute,
  Project,
  WorkspaceSettings,
} from '../../types';
import { POLICY_VERSIONS } from '../../lib/mockService';
import { getAdvancedFeatureFlags, setAdvancedToolsEnabled } from '../../lib/featureFlags';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Select } from '../../components/ui/select';

interface SettingsViewProps {
  session: AuthSession;
  settings: WorkspaceSettings;
  activeProject: Project | null;
  projectCount: number;
  documentCount: number;
  cardCount: number;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
  onExportJsonBackup: () => void;
  onArchiveProject: (projectId: string) => void;
  onSimulateSessionExpired: () => void;
  onDeleteAccount: () => void;
  onNavigate: (route: MainRoute) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  session,
  settings,
  activeProject,
  projectCount,
  documentCount,
  cardCount,
  onUpdateSettings,
  onExportJsonBackup,
  onArchiveProject,
  onSimulateSessionExpired,
  onDeleteAccount,
  onNavigate,
}) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [advancedToolsEnabled, setAdvancedToolsEnabledState] = useState(() =>
    Object.values(getAdvancedFeatureFlags()).some(Boolean)
  );

  const storagePercent = Math.min(
    92,
    Math.max(8, projectCount * 6 + documentCount * 2 + cardCount * 2)
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-8 space-y-8">
      <div className="border-b border-white/[0.06] pb-4 space-y-1">
        <h1 className="font-display text-2xl font-semibold text-[#F1F3F4]">
          Settings & Account
        </h1>
        <p className="text-xs text-[#80868B]">
          Workspace defaults, free-tier usage visibility, backup export, legal
          records, and prototype resilience controls.
        </p>
      </div>

      {/* Free Tier & Usage */}
      <section className="rounded-2xl border border-white/10 bg-[#18191B] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">
              Workspace Plan & Storage
            </h2>
            <p className="text-xs text-[#9AA0A6]">
              Free workspace · Dramora pauses new AI tasks gracefully if quota is
              reached rather than charging or showing upsells.
            </p>
          </div>
          <Badge variant="success">Free Workspace</Badge>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-[#C4C7C5]">
            <span>
              Structured Production Data ({projectCount} projects ·{' '}
              {documentCount} docs · {cardCount} ref cards)
            </span>
            <span className="tabular-nums text-[#A8C7FA]">{storagePercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#131314]">
            <div
              className="h-full rounded-full bg-[#A8C7FA] transition-all"
              style={{ width: `${storagePercent}%` }}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#18191B] p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">Advanced tools</h2>
            <p className="mt-1 text-sm leading-5 text-[#9AA0A6]">
              Reveal Bible, timeline, relationship mapping, platform research, production prep, packs and continuity tools.
            </p>
          </div>
          <input
            type="checkbox"
            aria-label="Enable advanced tools"
            checked={advancedToolsEnabled}
            onChange={(event) => {
              const enabled = event.target.checked;
              setAdvancedToolsEnabled(enabled);
              setAdvancedToolsEnabledState(enabled);
            }}
            className="h-5 w-5 shrink-0 accent-[#A8C7FA]"
          />
        </div>
      </section>

      {/* Defaults */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#18191B] p-5">
        <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">
          Creative & Editor Defaults
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs">
            <span className="text-[#9AA0A6]">Default Dramora Autonomy</span>
            <Select
              value={settings.defaultAutonomy}
              onChange={(e) =>
                onUpdateSettings({
                  defaultAutonomy: e.target.value as AutonomyMode,
                })
              }
            >
              <option value="Guided">Guided</option>
              <option value="Balanced">Balanced</option>
              <option value="Autonomous">Autonomous</option>
            </Select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[#9AA0A6]">Default External Target Platform</span>
            <Select
              value={settings.defaultTargetPlatform}
              onChange={(e) =>
                onUpdateSettings({
                  defaultTargetPlatform: e.target
                    .value as WorkspaceSettings['defaultTargetPlatform'],
                })
              }
            >
              <option value="Not verified">Not verified</option>
              <option value="Runway Gen-4">Runway Gen-4</option>
              <option value="Veo 3">Veo 3</option>
              <option value="Kling 2.1">Kling 2.1</option>
              <option value="Sora">Sora</option>
            </Select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[#9AA0A6]">Screenplay Typography</span>
            <Select
              value={settings.screenplayFontSize}
              onChange={(e) =>
                onUpdateSettings({
                  screenplayFontSize: e.target
                    .value as WorkspaceSettings['screenplayFontSize'],
                })
              }
            >
              <option value="Standard (12pt)">Standard (12pt)</option>
              <option value="Comfortable (14pt)">Comfortable (14pt)</option>
            </Select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[#9AA0A6]">
              Auto-Checkpoint Interval (wired timer)
            </span>
            <Select
              value={String(settings.autoCheckpointMinutes)}
              onChange={(e) =>
                onUpdateSettings({
                  autoCheckpointMinutes: Number(e.target.value) as 5 | 10 | 15,
                })
              }
            >
              <option value="5">Every 5 minutes</option>
              <option value="10">Every 10 minutes</option>
              <option value="15">Every 15 minutes</option>
            </Select>
          </label>
        </div>

        <div className="space-y-2 border-t border-white/[0.06] pt-3">
          <label className="flex items-center justify-between text-xs text-[#C4C7C5] cursor-pointer">
            <span>Show derived scene numbers in Screenplay navigator</span>
            <input
              type="checkbox"
              checked={settings.showSceneNumbersInScript}
              onChange={(e) =>
                onUpdateSettings({ showSceneNumbersInScript: e.target.checked })
              }
              className="rounded border-white/20 bg-[#131314]"
            />
          </label>
          <label className="flex items-center justify-between text-xs text-[#C4C7C5] cursor-pointer">
            <span>Notify when Dramora stages an approval card</span>
            <input
              type="checkbox"
              checked={settings.notifyOnApprovalNeeded}
              onChange={(e) =>
                onUpdateSettings({ notifyOnApprovalNeeded: e.target.checked })
              }
              className="rounded border-white/20 bg-[#131314]"
            />
          </label>
          <label className="flex items-center justify-between text-xs text-[#C4C7C5] cursor-pointer">
            <span>Notify on continuity warnings</span>
            <input
              type="checkbox"
              checked={settings.notifyOnContinuityWarning}
              onChange={(e) =>
                onUpdateSettings({
                  notifyOnContinuityWarning: e.target.checked,
                })
              }
              className="rounded border-white/20 bg-[#131314]"
            />
          </label>
        </div>
      </section>

      {/* Prototype Simulation Controls */}
      <section className="space-y-3 rounded-2xl border border-white/10 bg-[#18191B] p-5">
        <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">
          Resilience & Edge-State Verification
        </h2>
        <p className="text-xs text-[#80868B]">
          Test offline autosave recovery, free-tier quota pause behavior, or
          session expiration without leaving the workspace.
        </p>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ simulateOffline: !settings.simulateOffline })
            }
            className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition-colors ${
              settings.simulateOffline
                ? 'border-amber-400/50 bg-amber-500/10 text-amber-200'
                : 'border-white/10 bg-[#131314] text-[#C4C7C5]'
            }`}
          >
            <span className="flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5" />
              <span>Simulate Offline</span>
            </span>
            <span>{settings.simulateOffline ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                simulateQuotaReached: !settings.simulateQuotaReached,
              })
            }
            className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition-colors ${
              settings.simulateQuotaReached
                ? 'border-amber-400/50 bg-amber-500/10 text-amber-200'
                : 'border-white/10 bg-[#131314] text-[#C4C7C5]'
            }`}
          >
            <span className="flex items-center gap-2">
              <ZapOff className="h-3.5 w-3.5" />
              <span>Simulate Quota</span>
            </span>
            <span>{settings.simulateQuotaReached ? 'Reached' : 'Normal'}</span>
          </button>

          <button
            type="button"
            onClick={onSimulateSessionExpired}
            className="flex items-center justify-between rounded-xl border border-white/10 bg-[#131314] px-3 py-2.5 text-xs text-[#C4C7C5] hover:bg-[#202124]"
          >
            <span className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#A8C7FA]" />
              <span>Expire Session</span>
            </span>
            <span>Test</span>
          </button>
        </div>
      </section>

      {/* Backup, Legal & Account Actions */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#18191B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">
              Data Backup, Legal & Account
            </h2>
            <p className="text-xs text-[#80868B]">
              Accepted Terms {session.tosAcceptedVersion ?? POLICY_VERSIONS.terms} ·
              Privacy {session.privacyAcceptedVersion ?? POLICY_VERSIONS.privacy}{' '}
              {session.policyAcceptedAt ? `(${session.policyAcceptedAt})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className="inline-flex items-center gap-1 text-[#A8C7FA] hover:underline"
            >
              <Shield className="h-3 w-3" />
              <span>Terms</span>
            </button>
            <span className="text-[#80868B]">·</span>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="text-[#A8C7FA] hover:underline"
            >
              Privacy
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-white/[0.06] pt-4">
          <Button type="button" variant="secondary" size="sm" onClick={onExportJsonBackup}>
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </Button>

          {activeProject && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onArchiveProject(activeProject.id)}
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Archive “{activeProject.title}”</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            className="text-red-300 hover:bg-red-500/10 hover:text-red-200 ml-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Account</span>
          </Button>
        </div>
      </section>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent onClose={() => setDeleteDialogOpen(false)} className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Account Deletion</DialogTitle>
            <DialogDescription>
              Export a JSON backup first if you want a local copy of your scripts
              and reference cards. Confirming signs you out and clears your local
              session in this prototype.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setDeleteDialogOpen(false);
                onDeleteAccount();
              }}
              className="bg-red-500/90 text-white hover:bg-red-500"
            >
              Confirm Account Deletion
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
