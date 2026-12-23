import { signalFragment } from '../data/terminal';

export type PanelState = {
  route: string;
  spot: string | null;
  scrollTop?: number;
  parent?: string;
};

export function relativePanelRoute(home: URL, page: URL) {
  if (page.origin !== home.origin || !page.pathname.startsWith(home.pathname))
    return;
  return page.pathname.slice(home.pathname.length) + page.hash || undefined;
}

export function panelFromLocation(page: URL, saved?: PanelState) {
  const translated = page.searchParams.get('switch') === '1';
  if (page.hash === signalFragment) {
    return { state: { route: signalFragment, spot: null }, translated };
  }
  if (!translated) return { state: saved, translated };
  const route = page.searchParams.get('panel');
  const spot = page.searchParams.get('spot');
  const parent = page.searchParams.get('parent') ?? undefined;
  return { state: route ? { route, spot, parent } : undefined, translated };
}

export function linkToTranslatedPanel(destination: URL, state?: PanelState) {
  destination.searchParams.delete('panel');
  destination.searchParams.delete('spot');
  destination.searchParams.delete('parent');
  if (!state) return;
  destination.searchParams.set('panel', state.route);
  if (state.spot) destination.searchParams.set('spot', state.spot);
  if (state.parent) destination.searchParams.set('parent', state.parent);
}
