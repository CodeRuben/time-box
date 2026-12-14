const TRANSITION_FALLBACK_TIMEOUT_MS = 700;

interface ViewTransitionHandle {
  finished: Promise<void>;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (
    updateCallback: () => void | Promise<void>
  ) => ViewTransitionHandle;
};

type RouterLike = {
  push: (href: string) => void;
};

interface RouteTransitionOptions {
  /** Keep the snapshot until `finishHeldRouteTransition` stamps the destination. */
  holdForDestination?: boolean;
  prepareOutgoing?: () => void;
  onFinished?: () => void;
}

let pendingResolve: (() => void) | null = null;
let pendingTargetPath: string | null = null;
let fallbackTimer: number | null = null;
let transitionInFlight = false;
let holdForDestination = false;
let scrollContentToTop: (() => void) | null = null;

export function isPlainLeftClick(event: React.MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function registerRouteScrollReset(reset: () => void): () => void {
  scrollContentToTop = reset;
  return () => {
    if (scrollContentToTop === reset) scrollContentToTop = null;
  };
}

function releaseSnapshot() {
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
  pendingTargetPath = null;
  holdForDestination = false;
  scrollContentToTop?.();
  // The browser snapshots after this promise resolves, so include the reset scroll.
  document.documentElement.getBoundingClientRect();
  const resolve = pendingResolve;
  pendingResolve = null;
  resolve?.();
}

function pathMatches(pathname: string, target: string): boolean {
  if (pathname === target) return true;
  if (target === "/") return false;
  return pathname.startsWith(`${target}/`);
}

/** Completes a navigation that should snapshot as soon as the next route commits. */
export function completeRouteViewTransition(pathname: string) {
  if (pendingResolve === null || pendingTargetPath === null) return;
  if (holdForDestination) return;
  if (pathMatches(pathname, pendingTargetPath)) releaseSnapshot();
}

export function hasHeldRouteTransition(pathname: string): boolean {
  return (
    holdForDestination &&
    pendingResolve !== null &&
    pendingTargetPath === pathname
  );
}

/** Completes a navigation that waited for a destination element to mount. */
export function finishHeldRouteTransition(pathname: string) {
  if (pendingResolve === null || pendingTargetPath === null) return;
  if (pathname !== pendingTargetPath) return;
  releaseSnapshot();
}

export function navigateWithViewTransition(
  router: RouterLike,
  href: string,
  options?: RouteTransitionOptions
) {
  const doc = document as ViewTransitionDocument;

  if (typeof doc.startViewTransition !== "function" || transitionInFlight) {
    if (transitionInFlight) releaseSnapshot();
    router.push(href);
    return;
  }

  options?.prepareOutgoing?.();
  pendingTargetPath = href;
  holdForDestination = options?.holdForDestination ?? false;
  document.documentElement.dataset.viewTransitioning = "true";
  transitionInFlight = true;

  let transition: ViewTransitionHandle;
  try {
    transition = doc.startViewTransition(() => {
      return new Promise<void>((resolve) => {
        pendingResolve = resolve;
        fallbackTimer = window.setTimeout(() => {
          releaseSnapshot();
        }, TRANSITION_FALLBACK_TIMEOUT_MS);
        router.push(href);
      });
    });
  } catch {
    transitionInFlight = false;
    pendingResolve = null;
    pendingTargetPath = null;
    holdForDestination = false;
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    delete document.documentElement.dataset.viewTransitioning;
    options?.onFinished?.();
    router.push(href);
    return;
  }

  void transition.finished.finally(() => {
    transitionInFlight = false;
    delete document.documentElement.dataset.viewTransitioning;
    options?.onFinished?.();
  });
}
