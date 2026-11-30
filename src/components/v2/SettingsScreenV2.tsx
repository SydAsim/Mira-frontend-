import { useState } from 'react';
import {
  Globe,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Separator } from '../ui/separator';
import { Switch } from '../ui/switch';
import type { DashboardVersion } from '../../utils/v2DashboardLogic';

interface SettingsScreenV2Props {
  version: 'v2' | 'v3';
  bilingualMode: boolean;
  onBilingualModeChange: (enabled: boolean) => void;
  darkMode: boolean;
  onDarkModeChange: (enabled: boolean) => void;
  onSwitchVersion: (version: DashboardVersion) => void;
}

export function SettingsScreenV2({
  version,
  bilingualMode,
  onBilingualModeChange,
  darkMode,
  onDarkModeChange,
  onSwitchVersion,
}: SettingsScreenV2Props) {
  const [strictPrimaryRead, setStrictPrimaryRead] = useState(true);
  const [autoRecoverAlternate, setAutoRecoverAlternate] = useState(true);
  const [smsAfterVerify, setSmsAfterVerify] = useState(true);
  const [escalateOnTimeout, setEscalateOnTimeout] = useState(true);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <Card className="lg:col-span-7">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--v2-primary)]" strokeWidth={1.8} />
            <CardTitle className="text-[16px]">Verification Gate Policy</CardTitle>
          </div>
          <CardDescription>
            Deterministic checks enforced between Execute and spoken patient confirmation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--v2-text)]">
                Strict Primary Read-After-Write
              </div>
              <div className="text-xs text-[var(--v2-muted)] mt-0.5">
                Bypass read replicas so concurrent walk-in bookings are caught immediately
              </div>
            </div>
            <Switch
              aria-label="Strict Primary Read-After-Write"
              checked={strictPrimaryRead}
              onCheckedChange={setStrictPrimaryRead}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--v2-text)]">
                Automatic Alternate Slot Recovery
              </div>
              <div className="text-xs text-[var(--v2-muted)] mt-0.5">
                Propose the next verified opening in Urdu or English when a slot lock collides
              </div>
            </div>
            <Switch
              aria-label="Automatic Alternate Slot Recovery"
              checked={autoRecoverAlternate}
              onCheckedChange={setAutoRecoverAlternate}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--v2-text)]">
                Gate SMS Dispatch on Verified Row
              </div>
              <div className="text-xs text-[var(--v2-muted)] mt-0.5">
                Send appointment confirmation SMS only after post-condition returns 1 row
              </div>
            </div>
            <Switch
              aria-label="Gate SMS Dispatch on Verified Row"
              checked={smsAfterVerify}
              onCheckedChange={setSmsAfterVerify}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--v2-text)]">
                Front-Desk Escalation on LIS Timeout
              </div>
              <div className="text-xs text-[var(--v2-muted)] mt-0.5">
                Route unverified pathology updates to reception callback queue within 10 minutes
              </div>
            </div>
            <Switch
              aria-label="Front-Desk Escalation on LIS Timeout"
              checked={escalateOnTimeout}
              onCheckedChange={setEscalateOnTimeout}
            />
          </div>
        </CardContent>
      </Card>

      <div className="lg:col-span-5 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[var(--v2-primary)]" strokeWidth={1.8} />
              <CardTitle className="text-[16px]">Clinic Reception Mode</CardTitle>
            </div>
            <CardDescription>
              Active outpatient language routing for Shifa Outpatient Clinic
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-2xl mira-v2-glass-subtle p-3.5">
              <div>
                <div className="text-sm font-medium text-[var(--v2-text)]">
                  Bilingual Urdu & English
                </div>
                <div className="text-xs text-[var(--v2-muted)] mt-0.5">
                  {bilingualMode
                    ? 'Active: Routing Urdu, English, and bilingual calls'
                    : 'Paused: Showing English-only reception traces'}
                </div>
              </div>
              <Switch
                aria-label="Bilingual Urdu and English mode"
                checked={bilingualMode}
                onCheckedChange={onBilingualModeChange}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-[var(--v2-muted)]">
              <span>Clinic timezone</span>
              <Badge variant="outline">Asia/Karachi (UTC+5)</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--v2-primary)]" strokeWidth={1.8} />
              <CardTitle className="text-[16px]">Interface Appearance & Version</CardTitle>
            </div>
            <CardDescription>
              Switch between Liquid Glass Light/Dark or Classic v1 workspace
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                {darkMode ? (
                  <Moon className="w-4 h-4 text-[var(--v2-primary)]" strokeWidth={1.75} />
                ) : (
                  <Sun className="w-4 h-4 text-[#D99535]" strokeWidth={1.75} />
                )}
                <div>
                  <div className="text-sm font-medium text-[var(--v2-text)]">
                    Dark Glass Theme
                  </div>
                  <div className="text-xs text-[var(--v2-muted)]">
                    {darkMode ? 'Obsidian Liquid Glass active' : 'Cool-white Liquid Glass active'}
                  </div>
                </div>
              </div>
              <Switch
                aria-label="Toggle dark glass theme"
                checked={darkMode}
                onCheckedChange={onDarkModeChange}
              />
            </div>

            <Separator />

            <div className="space-y-2.5">
              <div>
                <div className="text-sm font-medium text-[var(--v2-text)]">
                  Dashboard Experience
                </div>
                <div className="text-xs text-[var(--v2-muted)]">
                  Switch seamlessly between v1 Classic, v1.2 (Recent Calls in Overview), v2 Liquid Glass, and v3 Soft Glass
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSwitchVersion('v1')}
                >
                  <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>v1 Classic</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSwitchVersion('v1.2')}
                >
                  <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>v1.2</span>
                </Button>
                <Button
                  variant={version === 'v2' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => onSwitchVersion('v2')}
                >
                  <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>v2 Glass</span>
                </Button>
                <Button
                  variant={version === 'v3' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => onSwitchVersion('v3')}
                >
                  <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>v3 Glass</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
