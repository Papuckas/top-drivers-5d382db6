import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as contextModule from '../game/state/gameContext';
import { useGame } from '../game/state/gameStore';

vi.mock('../game/lib/api', () => ({
  fetchGlobalCatalog: vi.fn(async () => ({ customCars: [], carOverrides: {} })),
  fetchAdventCalendar: vi.fn(async () => null),
  fetchAdminStatus: vi.fn(async () => ({ configured: true, isAdmin: false })),
  fetchCurrentSession: vi.fn(async () => ({
    user: { id: 'test-driver', username: 'TestDriver', isAdmin: false },
    profile: null,
  })),
}));

function ProfileReader() {
  const { authLoading, authUser, profile } = useGame();
  if (authLoading) return null;
  return <output aria-label="driver">{authUser?.username}:{profile.garage.length}</output>;
}

afterEach(() => {
  cleanup();
  vi.doUnmock('../game/state/gameContext');
});

describe('Game context during provider updates', () => {
  it('lets an existing consumer read a signed-in profile after the provider module reloads', async () => {
    // Hot updates reevaluate the provider, but leave its unchanged context dependency intact.
    vi.resetModules();
    vi.doMock('../game/state/gameContext', () => contextModule);
    const { GameProvider } = await import('../game/state/gameStore');

    const view = render(<GameProvider><ProfileReader /></GameProvider>);
    expect(await screen.findByLabelText('driver')).toHaveTextContent('TestDriver:6');
    view.rerender(<GameProvider><ProfileReader /></GameProvider>);
    expect(screen.getByLabelText('driver')).toHaveTextContent('TestDriver:6');
  });
});