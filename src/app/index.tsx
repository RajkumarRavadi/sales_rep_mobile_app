import { Redirect } from 'expo-router';

// Customers is the only screen so far. Point this at Home once it is built.
export default function Index() {
  return <Redirect href="/customers" />;
}
