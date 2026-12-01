import { useEffect, useState } from 'react';
import type { ClinicTimeSlot, DateRangeSelection } from './types/mira';
import { CLINIC_TIME_SLOTS, TODAY_ISO } from './data/calendarData';
import {
  applySlotEdit,
  releaseBookedSlot,
  type SlotEditInput,
} from './utils/calendarLogic';
import { getPresetRange } from './utils/dateRangeLogic';
import { DashboardV1 } from './components/DashboardV1';

export default function App() {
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
    document.documentElement.classList.remove('dark');
  }, []);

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

  return (
    <DashboardV1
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
      isCommandOpen={isCommandOpen}
      onOpenCommandChange={setIsCommandOpen}
    />
  );
}
