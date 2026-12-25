export interface ExternalLinkRuntimeEnv {
  userAgent: string;
  isStandalone: boolean;
  platform?: string;
  maxTouchPoints?: number;
}

export interface ExternalNavigationDecision {
  mode: 'native_new_tab' | 'redirect';
  href: string;
}

function parseIOSMajorVersion(ua: string): number | null {
  const osMatch = ua.match(/OS (\d+)[._]/i);
  if (osMatch) return Number(osMatch[1]);

  const versionMatch = ua.match(/Version\/(\d+)\./i);
  if (versionMatch) return Number(versionMatch[1]);

  return null;
}

export function resolveExternalNavigation(
  url: string,
  env: ExternalLinkRuntimeEnv
): ExternalNavigationDecision {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { mode: 'native_new_tab', href: url };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { mode: 'native_new_tab', href: url };
  }

  const ua = env.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (env.platform === 'MacIntel' && (env.maxTouchPoints ?? 0) > 1);

  const isKnownIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isIOSInAppBrowser =
    isIOS &&
    !env.isStandalone &&
    !isKnownIOSBrowser &&
    (/FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|Twitter|MicroMessenger|GSA\//i.test(ua) ||
      (!/Safari\//i.test(ua) && /AppleWebKit/i.test(ua)));

  if (isIOS && (env.isStandalone || isIOSInAppBrowser)) {
    const major = parseIOSMajorVersion(ua);
    if (major === null || major >= 17) {
      return { mode: 'redirect', href: `x-safari-${parsed.href}` };
    }
    return { mode: 'native_new_tab', href: parsed.href };
  }

  const isAndroid = /Android/i.test(ua);
  const isAndroidWebView =
    isAndroid &&
    (/;\s*wv\)/i.test(ua) ||
      /FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|Twitter|MicroMessenger/i.test(ua));

  if (isAndroid && (env.isStandalone || isAndroidWebView)) {
    const scheme = parsed.protocol.replace(':', '');
    const hostAndRest = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;

    let packagePart = '';
    if (/SamsungBrowser\//i.test(ua)) {
      packagePart = 'package=com.sec.android.app.sbrowser;';
    } else if (
      /Chrome\//i.test(ua) &&
      !/EdgA\/|OPR\/|Firefox\/|DuckDuckGo\//i.test(ua) &&
      !isAndroidWebView
    ) {
      packagePart = 'package=com.android.chrome;';
    }

    const fallback = encodeURIComponent(parsed.href);
    const intentHref = `intent://${hostAndRest}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;${packagePart}S.browser_fallback_url=${fallback};end`;

    return { mode: 'redirect', href: intentHref };
  }

  return { mode: 'native_new_tab', href: parsed.href };
}

export function detectRuntimeEnvironment(): ExternalLinkRuntimeEnv {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { userAgent: '', isStandalone: false };
  }

  const navStandalone = Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;

  return {
    userAgent: navigator.userAgent || '',
    isStandalone: navStandalone || mediaStandalone,
    platform: navigator.platform || '',
    maxTouchPoints: navigator.maxTouchPoints || 0,
  };
}

export function handleExternalLinkClick(
  event: {
    preventDefault: () => void;
    metaKey?: boolean;
    ctrlKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
    button?: number;
  },
  url: string
): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  if (typeof event.button === 'number' && event.button !== 0) {
    return;
  }

  const decision = resolveExternalNavigation(url, detectRuntimeEnvironment());
  if (decision.mode === 'redirect') {
    event.preventDefault();
    window.location.href = decision.href;
  }
}
