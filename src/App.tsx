import { useEffect, useState } from 'react';
import type { ClinicTimeSlot, DateRangeSelection } from './types/mira';
import { CLINIC_TIME_SLOTS, TODAY_ISO } from './data/calendarData';
import {
  applySlotEdit,
  releaseBookedSlot,
  type SlotEditInput,
} from './utils/calendarLogic';
import { getPresetRange } from './utils/dateRangeLogic';
import {
  isGlassDashboardVersion,
  normalizeDashboardVersion,
  type DashboardVersion,
} from './utils/v2DashboardLogic';
import { DashboardV1 } from './components/DashboardV1';
import { DashboardV2 } from './components/v2/DashboardV2';

const VERSION_STORAGE_KEY = 'mira-dashboard-version';
const DARK_STORAGE_KEY = 'mira-v2-dark-mode';

function loadInitialVersion(): DashboardVersion {
  try {
    return normalizeDashboardVersion(window.localStorage.getItem(VERSION_STORAGE_KEY));
  } catch {
    // Ignore storage read errors
  }
  return 'v2';
}

function loadInitialDarkMode(): boolean {
  try {
    return window.localStorage.getItem(DARK_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [dashboardVersion, setDashboardVersion] = useState<DashboardVersion>(
    loadInitialVersion
  );
  const [darkMode, setDarkMode] = useState<boolean>(loadInitialDarkMode);
  const [bilingualMode, setBilingualMode] = useState<boolean>(true);
  const [clinicSlots, setClinicSlots] = useState<ClinicTimeSlot[]>(CLINIC_TIME_SLOTS);
  const [selectedCallId, setSelectedCallId] = useState<string>('CALL-8492');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(TODAY_ISO);
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);

  const [dateSelection, setDateSelection] = useState<DateRangeSelection>(() => {
    const initial = getPresetRange('7d', TODAY_ISO);
    return {
      preset: '7d',
      startIso: initial.startIso,
      endIso: initial.endIso,
      compareEnabled: true,
    };
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(VERSION_STORAGE_KEY, dashboardVersion);
    } catch {
      // Ignore storage errors
    }
  }, [dashboardVersion]);

  useEffect(() => {
    const shouldBeDark = isGlassDashboardVersion(dashboardVersion) && darkMode;
    document.documentElement.classList.toggle('dark', shouldBeDark);
    try {
      window.localStorage.setItem(DARK_STORAGE_KEY, String(darkMode));
    } catch {
      // Ignore storage errors
    }
  }, [dashboardVersion, darkMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAddSlot = (newSlot: ClinicTimeSlot) => {
    setClinicSlots((prev) => [
      ...prev.filter(
        (s) =>
          !(
            s.status === 'open' &&
            s.dateIso === newSlot.dateIso &&
            Math.floor(s.startHour) === Math.floor(newSlot.startHour)
          )
      ),
      newSlot,
    ]);
  };

  const handleUpdateSlot = (slotId: string, patch: SlotEditInput) => {
    setClinicSlots((prev) => applySlotEdit(prev, slotId, patch));
  };

  const handleReleaseSlot = (slotId: string) => {
    setClinicSlots((prev) => releaseBookedSlot(prev, slotId));
  };

  if (dashboardVersion === 'v1' || dashboardVersion === 'v1.2') {
    return (
      <DashboardV1
        version={dashboardVersion}
        clinicSlots={clinicSlots}
        onAddSlot={handleAddSlot}
        onUpdateSlot={handleUpdateSlot}
        onReleaseSlot={handleReleaseSlot}
        selectedCallId={selectedCallId}
        onSelectCallId={setSelectedCallId}
        dateSelection={dateSelection}
        onDateSelectionChange={setDateSelection}
        selectedCalendarDate={selectedCalendarDate}
        onSelectedCalendarDateChange={setSelectedCalendarDate}
        onSwitchVersion={setDashboardVersion}
        isCommandOpen={isCommandOpen}
        onOpenCommandChange={setIsCommandOpen}
      />
    );
  }

  return (
    <DashboardV2
      version={dashboardVersion === 'v3' ? 'v3' : 'v2'}
      clinicSlots={clinicSlots}
      onAddSlot={handleAddSlot}
      onUpdateSlot={handleUpdateSlot}
      onReleaseSlot={handleReleaseSlot}
      selectedCallId={selectedCallId}
      onSelectCallId={setSelectedCallId}
      dateSelection={dateSelection}
      onDateSelectionChange={setDateSelection}
      selectedCalendarDate={selectedCalendarDate}
      onSelectedCalendarDateChange={setSelectedCalendarDate}
      bilingualMode={bilingualMode}
      onBilingualModeChange={setBilingualMode}
      darkMode={darkMode}
      onDarkModeChange={setDarkMode}
      onSwitchVersion={setDashboardVersion}
      isCommandOpen={isCommandOpen}
      onOpenCommandChange={setIsCommandOpen}
    />
  );
}
