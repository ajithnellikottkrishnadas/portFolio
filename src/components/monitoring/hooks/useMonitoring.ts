import { useState } from 'react';

export type TimeInterval = '1H' | '2H' | '4H' | '8H' | '24H' | '7D' | '30D';

const TIME_LABELS: Record<TimeInterval, string> = {
  '1H': 'Last 1 Hour',
  '2H': 'Last 2 Hours',
  '4H': 'Last 4 Hours',
  '8H': 'Last 8 Hours',
  '24H': 'Last 24 Hours',
  '7D': 'Last 7 Days',
  '30D': 'Last 30 Days',
};

export function useMonitoring() {
  const [interval, setInterval] = useState<TimeInterval>('24H');
  const [customDate, setCustomDate] = useState<{ start: Date; end: Date } | null>(null);

  return {
    interval,
    setInterval,
    customDate,
    setCustomDate,
    timeRangeLabel: TIME_LABELS[interval],
    loading: false,
    error: null,
    lastUpdated: new Date().toLocaleTimeString(),
  };
}
