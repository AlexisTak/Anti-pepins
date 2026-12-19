import { Redirect } from 'expo-router';

/** Old history links remain safe after removal of on-device history. */
export default function HistoryRemovedRoute() {
  return <Redirect href="/" />;
}
