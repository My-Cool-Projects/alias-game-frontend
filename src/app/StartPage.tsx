import { HomePage } from '../features/home/HomePage.tsx';
import { LandingPage } from '../features/landing/LandingPage.tsx';
import { useSession } from '../shared/session/session.ts';

/** `/` is the home page of a player and the landing page of a guest. */
export function StartPage() {
  const isPlayer = useSession(({ status }) => status === 'player');
  return isPlayer ? <HomePage /> : <LandingPage />;
}
