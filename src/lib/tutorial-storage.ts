export const TUTORIAL_STORAGE_KEY = 'fismovie_dismissed_module_tutorials';
export const TUTORIAL_DISABLE_ALL_KEY = 'fismovie_tutorials_disabled_all';

// In-memory fallback so dismissals always persist during the session even if localStorage is restricted
const memoryDismissedModules = new Set<string>();
let memoryDisabledAll = false;

export function isIgnoredTutorialRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return true;
  return (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/assinar') ||
    pathname.startsWith('/avaliacao') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/subscription') ||
    pathname.startsWith('/assinatura') ||
    pathname.startsWith('/offline')
  );
}

/**
 * Single source of truth mapping any frontend route (English or Portuguese rewrite)
 * to its canonical module tutorial ID.
 */
export function getTutorialModuleId(pathname: string | null | undefined): string | null {
  if (!pathname || isIgnoredTutorialRoute(pathname)) return null;

  if (pathname === '/' || pathname === '/dashboard') return 'dashboard';
  if (pathname.startsWith('/patients') || pathname.startsWith('/pacientes')) return 'patients';
  if (pathname.startsWith('/appointments') || pathname.startsWith('/atendimentos')) return 'appointments';
  if (pathname.startsWith('/evaluations')) return 'evaluations';
  if (pathname.startsWith('/evolutions') || pathname.startsWith('/evolucoes')) return 'evolutions';
  if (pathname.startsWith('/reports') || pathname.startsWith('/relatorios')) return 'reports';
  if (pathname.startsWith('/team') || pathname.startsWith('/equipe')) return 'team';
  if (pathname.startsWith('/financial') || pathname.startsWith('/financeiro')) return 'financial';
  if (
    pathname.startsWith('/birthdays') ||
    pathname.startsWith('/aniversariantes') ||
    pathname.startsWith('/aniversarios')
  ) {
    return 'birthdays';
  }
  if (pathname.startsWith('/custom-forms') || pathname.startsWith('/avaliacoes')) return 'custom-forms';
  if (pathname.startsWith('/support') || pathname.startsWith('/suporte')) return 'support';

  return null;
}

export function getDismissedTutorialsMap(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, boolean>;
    }
    return {};
  } catch {
    return {};
  }
}

export function areAllTutorialsDisabled(): boolean {
  if (memoryDisabledAll) return true;
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(TUTORIAL_DISABLE_ALL_KEY) === 'true';
  } catch {
    return false;
  }
}

export function isModuleTutorialDismissed(moduleId: string): boolean {
  if (areAllTutorialsDisabled()) return true;
  if (memoryDismissedModules.has(moduleId)) return true;
  const map = getDismissedTutorialsMap();
  return map[moduleId] === true;
}

export function setModuleTutorialDismissed(moduleId: string, dismissed: boolean): void {
  if (dismissed) {
    memoryDismissedModules.add(moduleId);
  } else {
    memoryDismissedModules.delete(moduleId);
  }

  if (typeof window === 'undefined') return;
  try {
    const current = getDismissedTutorialsMap();
    if (dismissed) {
      current[moduleId] = true;
    } else {
      delete current[moduleId];
    }
    localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(current));
  } catch (e) {
    console.error('Error saving tutorial dismissal state:', e);
  }
}

export function setAllTutorialsDisabled(disabled: boolean): void {
  memoryDisabledAll = disabled;
  if (typeof window === 'undefined') return;
  try {
    if (disabled) {
      localStorage.setItem(TUTORIAL_DISABLE_ALL_KEY, 'true');
    } else {
      localStorage.removeItem(TUTORIAL_DISABLE_ALL_KEY);
    }
  } catch (e) {
    console.error('Error saving global tutorial dismissal state:', e);
  }
}
