import { useEffect, useState } from 'react';

import { timeOfDay, type TimeOfDay } from '@/art/flavors';
import { Colors } from '@/constants/theme';

/** The time of day on the phone's clock, checked once a minute. */
export function useTimeOfDay(): TimeOfDay {
  const [time, setTime] = useState(() => timeOfDay());
  useEffect(() => {
    const id = setInterval(() => setTime(timeOfDay()), 60_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/** Menu colors follow the town's time of day: Aurora Night colors at night, Aero colors otherwise. */
export function useTheme() {
  const time = useTimeOfDay();
  return Colors[time === 'night' ? 'dark' : 'light'];
}
