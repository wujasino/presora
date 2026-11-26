import { createRef } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Turnstile, type TurnstileHandle } from '@/components/Turnstile';

describe('Turnstile', () => {
  afterEach(() => {
    cleanup();
    delete window.turnstile;
  });

  it('reports the token, clears it on expiry or reset, and removes the widget', () => {
    const renderWidget = vi.fn().mockReturnValue('widget-id');
    const reset = vi.fn();
    const remove = vi.fn();
    window.turnstile = { render: renderWidget, reset, remove };
    const onToken = vi.fn();
    const ref = createRef<TurnstileHandle>();
    const view = render(<Turnstile ref={ref} onToken={onToken} />);
    const options = renderWidget.mock.calls[0][1];

    act(() => options.callback('token'));
    expect(onToken).toHaveBeenLastCalledWith('token');
    act(() => options['expired-callback']());
    expect(onToken).toHaveBeenLastCalledWith(null);
    act(() => ref.current?.reset());
    expect(reset).toHaveBeenCalledWith('widget-id');
    view.unmount();
    expect(remove).toHaveBeenCalledWith('widget-id');
  });

  it('reports widget failures instead of accepting a token', () => {
    const renderWidget = vi.fn().mockReturnValue('widget-id');
    window.turnstile = { render: renderWidget, reset: vi.fn(), remove: vi.fn() };
    const onToken = vi.fn();
    render(<Turnstile onToken={onToken} />);

    act(() => renderWidget.mock.calls[0][1]['error-callback']());
    expect(onToken).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('alert')).toHaveTextContent('Security verification could not load');
  });
});
