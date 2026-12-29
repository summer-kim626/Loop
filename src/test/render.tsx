import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { DEMO_ACCOUNT } from '../services/membership';

export function renderApp(path = '/') {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  return { user, ...utils };
}

/** 열려 있는 로그인 폼을 채우고 [로그인]을 누른다 */
export async function login(user: ReturnType<typeof userEvent.setup>, id: string = DEMO_ACCOUNT.id, password: string = DEMO_ACCOUNT.password) {
  await user.type(screen.getByLabelText('ID'), id);
  await user.type(screen.getByLabelText('비밀번호'), password);
  await user.click(screen.getByRole('button', { name: '로그인' }));
}
