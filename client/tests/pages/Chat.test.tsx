import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AxiosError } from 'axios';

import Chat from '@/pages/Chat';

vi.mock('@/hooks/useChat', () => ({ useAskQuestion: vi.fn() }));
import { useAskQuestion } from '@/hooks/useChat';

const mockAsk = vi.mocked(useAskQuestion);
const mutate = vi.fn();

beforeEach(() => {
  mutate.mockReset();
  mockAsk.mockReset();
  mockAsk.mockReturnValue({
    mutate,
    isPending: false,
  } as unknown as ReturnType<typeof useAskQuestion>);
});

function renderPage() {
  return render(
    <MemoryRouter>
      <Chat />
    </MemoryRouter>,
  );
}

describe('Chat', () => {
  it('shows starter examples on the empty transcript', () => {
    renderPage();
    expect(screen.getByText(/ask a question to get started/i)).toBeInTheDocument();
    expect(
      screen.getByText(/how many annual leave days/i),
    ).toBeInTheDocument();
  });

  it('sends a clicked example question', async () => {
    const user = userEvent.setup();
    mutate.mockImplementation((_input, handlers) =>
      handlers.onSuccess?.({ answer: 'You get 20 days of annual leave.' }),
    );
    renderPage();

    await user.click(
      screen.getByRole('button', { name: /how many annual leave days/i }),
    );

    expect(mutate).toHaveBeenCalledWith(
      { question: 'How many annual leave days do I get?' },
      expect.anything(),
    );
    expect(
      await screen.findByText('You get 20 days of annual leave.'),
    ).toBeInTheDocument();
  });

  it('sends the question and renders the answer', async () => {
    const user = userEvent.setup();
    mutate.mockImplementation((_input, handlers) =>
      handlers.onSuccess?.({ answer: 'You get 25 days of annual leave.' }),
    );
    renderPage();

    await user.type(
      screen.getByLabelText('Your question'),
      'How much annual leave?',
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(mutate).toHaveBeenCalledWith(
      { question: 'How much annual leave?' },
      expect.anything(),
    );
    // Both the user's turn and the assistant's answer are in the transcript.
    expect(screen.getByText('How much annual leave?')).toBeInTheDocument();
    expect(
      await screen.findByText('You get 25 days of annual leave.'),
    ).toBeInTheDocument();
  });

  it('rejects an empty question without calling the API', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText(/enter a question/i)).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('renders a clear message when the AI provider request fails', async () => {
    const user = userEvent.setup();
    const failed = new AxiosError('failed');
    failed.response = {
      status: 502,
      data: { error: 'AI_REQUEST_FAILED' },
    } as never;
    mutate.mockImplementation((_input, handlers) =>
      handlers.onError?.(failed),
    );
    renderPage();

    await user.type(screen.getByLabelText('Your question'), 'Anything?');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(
      await screen.findByText(/temporarily unavailable/i),
    ).toBeInTheDocument();
  });

  it('renders an error bubble when the assistant is unavailable', async () => {
    const user = userEvent.setup();
    const unavailable = new AxiosError('unavailable');
    unavailable.response = {
      status: 503,
      data: { error: 'AI_UNAVAILABLE' },
    } as never;
    mutate.mockImplementation((_input, handlers) =>
      handlers.onError?.(unavailable),
    );
    renderPage();

    await user.type(screen.getByLabelText('Your question'), 'Anything?');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(
      await screen.findByText(/assistant is not available right now/i),
    ).toBeInTheDocument();
  });
});
