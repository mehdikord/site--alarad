'use client';

import type { Driver, DriveStep, Side, Alignment } from 'driver.js';

/**
 * A single step of a guided tour.
 * `target` is the value of a `data-tour="…"` attribute on the page; omit it for a centred, element-less step.
 * Steps whose target isn't on screen (e.g. the desktop sidebar on mobile, an empty table's first row) are skipped,
 * unless `reveal` names a trigger that brings the target on screen.
 */
export interface TourStep {
  target?: string;
  title: string;
  /** trusted, static HTML written by us — never user content */
  body: string;
  side?: Side;
  align?: Alignment;
  /**
   * `data-tour` id of an element to click when `target` isn't visible yet — e.g. the "new …" button that opens
   * a create-form modal, or a tab of a tabbed form. Modals opened this way are closed again by the tour as soon as
   * a step outside them is shown, and when the tour ends.
   */
  reveal?: string;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const faDigits = (s: string) => s.replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
const MODAL = '[data-admin-modal]';

function isVisible(el: Element) {
  if (el.getClientRects().length === 0) return false;
  const style = getComputedStyle(el);
  return style.visibility !== 'hidden' && style.opacity !== '0';
}

/** first visible element carrying `data-tour="<id>"` (the same id may exist in desktop and mobile variants) */
function findTarget(id: string): Element | null {
  const nodes = document.querySelectorAll(`[data-tour="${CSS.escape(id)}"]`);
  for (const n of nodes) if (isVisible(n)) return n;
  return null;
}

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

async function waitFor<T>(fn: () => T | null, timeout = 4000): Promise<T | null> {
  const end = performance.now() + timeout;
  for (;;) {
    const v = fn();
    if (v || performance.now() > end) return v;
    await sleep(50);
  }
}

let active: Driver | null = null;

export async function runTour(steps: TourStep[]) {
  if (active?.isActive()) return;
  const { driver } = await import('driver.js');

  // keep steps that can be shown now, or revealed by a trigger that is on screen now
  const plan = steps.filter((s) => !s.target || findTarget(s.target) || (s.reveal && findTarget(s.reveal)));
  if (plan.length === 0) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const settle = reduceMotion ? 80 : 320; // let modal / tab enter animations finish before measuring
  const openedModals: Element[] = []; // modals this tour opened, top-most last

  const closeModal = async (modal: Element) => {
    if (!modal.isConnected) return;
    const btn =
      modal.querySelector<HTMLButtonElement>('button[aria-label="بستن"]') ??
      [...modal.querySelectorAll<HTMLButtonElement>('button[type="button"]')].find((b) => b.textContent?.trim() === 'انصراف');
    btn?.click();
    await waitFor(() => (modal.isConnected ? null : true), 1200);
  };

  /** bring step `i` on screen: close modals it isn't part of, click its `reveal` trigger if needed */
  const prepare = async (i: number) => {
    const step = plan[i];
    // close tour-opened modals (top-most first) that don't contain this step's target
    while (openedModals.length) {
      const top = openedModals[openedModals.length - 1];
      const el = step.target ? findTarget(step.target) : null;
      if (top.isConnected && el && top.contains(el)) break;
      openedModals.pop();
      await closeModal(top);
    }
    if (!step.target || findTarget(step.target) || !step.reveal) return;
    const trigger = findTarget(step.reveal);
    if (!trigger) return;
    const before = new Set(document.querySelectorAll(MODAL));
    (trigger as HTMLElement).click();
    const el = await waitFor(() => findTarget(step.target!));
    const modal = [...document.querySelectorAll(MODAL)].find((m) => !before.has(m));
    if (modal) openedModals.push(modal);
    if (el) await sleep(settle);
  };

  let busy = false;
  const go = async (delta: number) => {
    if (!active || busy) return;
    const next = (active.getActiveIndex() ?? 0) + delta;
    if (next < 0) return;
    if (next >= plan.length) return active.destroy();
    busy = true;
    try {
      await prepare(next);
      active?.moveTo(next);
    } finally {
      busy = false;
    }
  };

  // RTL keyboard: ← moves forward, → moves back (driver.js assumes LTR, so we handle keys ourselves)
  const onKey = (e: KeyboardEvent) => {
    if (!active?.isActive()) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      // let arrow keys work normally while typing in a field
      const t = e.target as HTMLElement | null;
      if (t?.closest('input,textarea,select,[contenteditable="true"]')) return;
      e.preventDefault();
      void go(e.key === 'ArrowLeft' ? 1 : -1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      active.destroy();
    }
  };

  const resolved: DriveStep[] = plan.map((s) => ({
    // resolved lazily: targets inside modals / tabs only exist after `prepare`
    element: s.target ? () => findTarget(s.target!) as Element : undefined,
    popover: { title: s.title, description: s.body, side: s.side, align: s.align ?? 'start' },
  }));

  active = driver({
    steps: resolved,
    animate: !reduceMotion,
    smoothScroll: !reduceMotion,
    scrollIntoView: { block: 'center' },
    overlayColor: '#1f1c1a',
    overlayOpacity: 0.62,
    stagePadding: 6,
    stageRadius: 14,
    popoverOffset: 14,
    popoverClass: 'admin-tour',
    allowClose: true,
    overlayClickBehavior: 'none',
    disableActiveInteraction: true,
    allowKeyboardControl: false,
    focus: 'popover',
    showProgress: true,
    showButtons: ['next', 'previous', 'close'],
    progressText: '{{current}} از {{total}}',
    nextBtnText: 'بعدی',
    prevBtnText: 'قبلی',
    doneBtnText: 'پایان راهنما',
    closeBtnLabel: 'بستن راهنما',
    onNextClick: () => void go(1),
    onPrevClick: () => void go(-1),
    onDoneClick: () => active?.destroy(),
    onPopoverRender: (popover) => {
      popover.wrapper.setAttribute('dir', 'rtl');
      popover.progress.textContent = faDigits(popover.progress.textContent ?? '');
      popover.closeButton.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    },
    onDestroyed: () => {
      window.removeEventListener('keydown', onKey, true);
      active = null;
      // put the page back the way the user left it
      void (async () => {
        while (openedModals.length) await closeModal(openedModals.pop()!);
      })();
    },
  });

  window.addEventListener('keydown', onKey, true);
  await prepare(0);
  active.drive(0);
}
