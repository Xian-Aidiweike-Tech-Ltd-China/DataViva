import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';

import ModalPlugin from '../src/index';

describe('ModalPlugin', () => {
  let plugin: ModalPlugin;
  let container: HTMLDivElement;
  let modalRoot: HTMLDivElement;

  beforeEach(() => {
    jest.restoreAllMocks();

    // ModalPlugin renders into a portal: #modal-root
    modalRoot = document.createElement('div');
    modalRoot.id = 'modal-root';
    document.body.appendChild(modalRoot);

    container = document.createElement('div');
    document.body.appendChild(container);

    plugin = new ModalPlugin();
  });

  afterEach(async () => {
    try {
      await plugin.destroy();
    } catch {
      // ignore
    }

    if (container.parentNode) container.parentNode.removeChild(container);
    if (modalRoot.parentNode) modalRoot.parentNode.removeChild(modalRoot);
  });

  test('render() should create overlay and keep it hidden when open=false', async () => {
    await plugin.initialize({ modalId: 'm1', open: false, title: 'T' });

    await plugin.render(container, undefined, { modalId: 'm1', open: false, title: 'T' });

    const overlay = document.querySelector('#modal-root .modal-overlay') as HTMLDivElement | null;
    expect(overlay).not.toBeNull();
    expect(overlay?.style.display).toBe('none');

    const modal = overlay?.querySelector('.modal') as HTMLDivElement | null;
    expect(modal).not.toBeNull();
  });

  test('render() should show overlay when open=true and close button hides it', async () => {
    // Make requestAnimationFrame synchronous for deterministic assertions
    const rafSpy = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      cb(0);
      return 0 as any;
    });

    await plugin.initialize({ modalId: 'm2', open: true, title: 'My Modal' });
    await plugin.render(container, undefined, { modalId: 'm2', open: true, title: 'My Modal' });

    const overlay = document.querySelector('#modal-root .modal-overlay') as HTMLDivElement | null;
    expect(overlay).not.toBeNull();
    expect(overlay?.style.display).toBe('flex');

    const closeBtn = document.querySelector('#modal-root .modal-close') as HTMLButtonElement | null;
    expect(closeBtn).not.toBeNull();

    closeBtn!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    // close handler hides immediately
    expect(overlay?.style.display).toBe('none');

    rafSpy.mockRestore();
  });

  test('clicking backdrop closes modal when backdrop.closeOnClick=true', async () => {
    const rafSpy = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      cb(0);
      return 0 as any;
    });

    await plugin.initialize({
      modalId: 'm3',
      open: true,
      title: 'Backdrop Close',
      closable: true,
      backdrop: { show: true, closeOnClick: true },
    });

    await plugin.render(container, undefined, {
      modalId: 'm3',
      open: true,
      title: 'Backdrop Close',
      closable: true,
      backdrop: { show: true, closeOnClick: true },
    });

    const overlay = document.querySelector('#modal-root .modal-overlay') as HTMLDivElement | null;
    expect(overlay?.style.display).toBe('flex');

    // Clicking directly on overlay (not modal) should close
    overlay!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(overlay?.style.display).toBe('none');

    rafSpy.mockRestore();
  });
});
