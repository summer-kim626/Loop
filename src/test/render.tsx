import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppRoutes } from '../App';
import { DETAIL_PATH } from '../lib/detailPath';
import { DEMO_ACCOUNT } from '../services/membership';

export function renderApp(path: string | { pathname: string; state: unknown } = '/') {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  return { user, ...utils };
}

/** 재고 카드를 눌렀을 때와 같은 상태로 상세를 연다 (REQ-171) */
export const renderDetail = (lotId: string) => renderApp({ pathname: DETAIL_PATH, state: { lotId } });

/** 열려 있는 로그인 폼을 채우고 [로그인]을 누른다 */
export async function login(user: ReturnType<typeof userEvent.setup>, id: string = DEMO_ACCOUNT.id, password: string = DEMO_ACCOUNT.password) {
  await user.type(screen.getByLabelText('ID'), id);
  await user.type(screen.getByLabelText('비밀번호'), password);
  await user.click(screen.getByRole('button', { name: '로그인' }));
}
