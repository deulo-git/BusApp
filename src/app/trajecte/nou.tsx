import { useLocalSearchParams } from 'expo-router';

import { JourneyFinder } from '@/components/journey-finder';

/** A trip to save as a favourite. */
export default function NewJourney() {
  const { from, to } = useLocalSearchParams<{ from?: string; to?: string }>();
  return <JourneyFinder start={from} end={to} />;
}
