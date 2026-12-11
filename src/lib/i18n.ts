export type Lang = "es" | "en";
export const DEFAULT_LANG: Lang = "es";

const es = {
  tagline: "El escudo inteligente de la justicia",
  nav_home: "Inicio",
  nav_new: "Nueva revisión",
  nav_docs: "Mis documentos",
  nav_agents: "Agentes IXBAL",
  nav_studio: "Doc Studio",
  nav_chronos: "Cronograma",
  nav_security: "Seguridad AEGIS",
  nav_settings: "Configuración",
  hero_title: "Protege tus documentos antes de presentarlos.",
  hero_sub:
    "Analiza, detecta riesgos, verifica evidencias y recibe correcciones con inteligencia artificial multiagente.",
  hero_cta: "Activar protección AEGIS",
  recent_docs: "Documentos recientes",
  pending_findings: "Hallazgos pendientes",
  critical_dates: "Fechas críticas",
  agent_activity: "Actividad de agentes",
  security_state: "Estado de seguridad",
  empty: "Sin datos todavía. Se llenará cuando analices tu primer documento.",
  planned: "Planeado para",
  login_title: "Iniciar sesión",
  email: "Correo electrónico",
  password: "Contraseña",
  show: "Mostrar contraseña",
  hide: "Ocultar contraseña",
  remember: "Recordarme",
  forgot: "Recuperar contraseña",
  sign_in: "Iniciar sesión",
  create_account: "Crear cuenta",
  google: "Continuar con Google",
  microsoft: "Continuar con Microsoft",
  provider_off: "No configurado",
  auth_off:
    "Supabase no está configurado en este entorno. El inicio de sesión está deshabilitado.",
  disclaimer:
    "IXBAL AEGIS no sustituye a un profesional del derecho ni garantiza resultados judiciales.",
  language: "Idioma",
  demo_title: "Modo demostración",
  demo_sub:
    "Acceso sin registro con documentos sintéticos. No expone datos de usuarios.",
} as const;

export type Key = keyof typeof es;

const en: Record<Key, string> = {
  tagline: "The intelligent shield of justice",
  nav_home: "Home",
  nav_new: "New review",
  nav_docs: "My documents",
  nav_agents: "IXBAL Agents",
  nav_studio: "Doc Studio",
  nav_chronos: "Timeline",
  nav_security: "AEGIS Security",
  nav_settings: "Settings",
  hero_title: "Protect your documents before you file them.",
  hero_sub:
    "Analyze, detect risks, verify evidence and get corrections from multi-agent artificial intelligence.",
  hero_cta: "Activate AEGIS protection",
  recent_docs: "Recent documents",
  pending_findings: "Pending findings",
  critical_dates: "Critical dates",
  agent_activity: "Agent activity",
  security_state: "Security status",
  empty: "No data yet. This fills in once you analyze your first document.",
  planned: "Planned for",
  login_title: "Sign in",
  email: "Email",
  password: "Password",
  show: "Show password",
  hide: "Hide password",
  remember: "Remember me",
  forgot: "Reset password",
  sign_in: "Sign in",
  create_account: "Create account",
  google: "Continue with Google",
  microsoft: "Continue with Microsoft",
  provider_off: "Not configured",
  auth_off: "Supabase is not configured in this environment. Sign-in is disabled.",
  disclaimer:
    "IXBAL AEGIS does not replace a legal professional and does not guarantee judicial outcomes.",
  language: "Language",
  demo_title: "Demo mode",
  demo_sub: "No-signup access with synthetic documents. Exposes no user data.",
};

export const dictionaries: Record<Lang, Record<Key, string>> = { es, en };

export function t(lang: Lang, key: Key): string {
  return dictionaries[lang][key] ?? dictionaries[DEFAULT_LANG][key];
}
