import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./dashboard.css";
import "./historyView.css";
import "./notes.css";
import "./tape.css";
import "./myShapes.css";
import "./shapeLibrary.css";
import "./attachments.css";
import "./viewCube.css";
import "./secondView.css";
import "./viewScrollbars.css";
import "./shortcuts.css";
import "./ribbonButtons.css";
import "./sketchImage.css";
import "./sketchLock.css";
import "./dashboardSelect.css";
import "./focusMode.css";
import "./fileBackups.css";
import "./drawingDimensions.css";
import "@/app/homeStart.css"; // [mis-mejoras] la entrada
import "@/app/blue-theme.generated.css"; // [mis-mejoras] tema azul (scripts/generate-blue-theme.mjs)
import "@/app/ownEase.css"; // [mis-mejoras] cotas, panel plegado y aro de los tutoriales
import "@/app/ownButtons.css"; // [mis-mejoras] el estilo propio de los botones
import { DiagnoseStrip } from "@/components/DiagnoseStrip";
import { HtmlSettingsRestore } from "@/components/HtmlSettingsRestore";
import { PointerKind } from "@/components/PointerKind";
import { LanguageNotLoadedNotice } from "@/components/LanguageNotLoadedNotice";
import { NewVersionNotice } from "@/components/NewVersionNotice";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { BRAND_LOGO_FAVICON_BOOT_SCRIPT } from "@/lib/brandLogo";
import { ORIGINAL_URL, OWN_SITE, ownBrandText } from "@/lib/ownBrand";
import { DOM_MUTATION_GUARD_SCRIPT } from "@/lib/domMutationGuard";
import { EDITOR_PROFILE_ELEMENT_ID, parseEditorProfile } from "@/lib/editorProfile";
import { LANGUAGE_BOOT_SCRIPT, type MessageKey } from "@/lib/i18n";
import { MESSAGES_ES } from "@/lib/messages.es"; // [mis-mejoras] español en lugar de alemán
import { MESSAGES_EN } from "@/lib/messages.en";
import { WelcomeGuideBody } from "@/components/WelcomeGuide";
import { LANGUAGES } from "@/lib/languages";
import { SHAPE_COLORS_BOOT_SCRIPT } from "@/lib/shapeColors";
import { SIMPLE_MODE_BOOT_SCRIPT } from "@/lib/simpleMode";
import { STORAGE_STAND_IN_SCRIPT } from "@/lib/storageStandIn";
import { TOOLBAR_SIZE_BOOT_SCRIPT } from "@/lib/toolbarSize";
import { VIEW_CUBE_POSITION_BOOT_SCRIPT } from "@/lib/viewCubePosition";

const NAME = "TrazoCube"; // [mis-mejoras] nombre, logo y dirección propios
const TITLE = "TrazoCube - Free 3D CAD for 3D printing in your browser";
const DESCRIPTION = "Easy 3D CAD for 3D printing, free in your browser. No account, no CAD experience: you build with solid shapes. Familiar from Tinkercad. STL, 3MF, STEP.";

// Tells search engines what layerling is: a free web application, not an
// article about one.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: NAME,
  url: `${OWN_SITE}/`,
  description: DESCRIPTION,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any (web browser)",
  inLanguage: [...LANGUAGES],
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  image: `${OWN_SITE}/assets/trazocube/trazocube-social.png`,
  isBasedOn: ORIGINAL_URL,
};
const SOCIAL_CARD = "/assets/trazocube/trazocube-social.png";

// Chrome and Edge announce "this can be installed" once, often before React is
// running. The event is kept for the start page's install button
// (InstallAppHint); preventDefault only stops the small bar on phones.
const INSTALL_PROMPT_SCRIPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__layerlingInstallPrompt=e;window.dispatchEvent(new Event("layerling-install-prompt"))});window.addEventListener("appinstalled",function(){window.__layerlingInstallPrompt=null;window.dispatchEvent(new Event("layerling-install-prompt"))});`;

export const metadata: Metadata = {
  // Damit die Bilder fuer Linkvorschauen als volle Adresse im Kopf stehen -
  // relative Angaben liest kein Forum und kein Messenger aus.
  metadataBase: new URL(OWN_SITE),
  alternates: { canonical: "/" },
  title: TITLE,
  description: DESCRIPTION,
  applicationName: NAME,
  manifest: "/manifest.webmanifest",
  icons: {
    // Das SVG ist das eigentliche Symbol; die .ico steht daneben fuer alles,
    // was stur /favicon.ico abholt, statt in den Kopf zu sehen.
    icon: [
      { url: "/assets/trazocube/trazocube-logo.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    // iOS nimmt hier ausschliesslich PNG. Stand da ein SVG, legte
    // "Zum Home-Bildschirm" einen Schnappschuss der Seite ab statt des Symbols.
    apple: { url: "/assets/trazocube/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  openGraph: {
    type: "website",
    siteName: NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    locale: "en",
    images: [{ url: SOCIAL_CARD, width: 1280, height: 640, type: "image/png", alt: TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [SOCIAL_CARD],
  },
};

export const viewport: Viewport = {
  // Faerbt die Leiste des Browsers und, wenn layerling als App laeuft, deren
  // Titelzeile. Die Werte sind die der Werkzeugleiste, hell wie dunkel.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#2b2116" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const editorProfile = parseEditorProfile(process.env.LAYERLING_EDITOR_PROFILE ?? "");
  return (
    // Translate tools add classes such as translated-ltr to <html>; that must not end in a hydration error (#191).
    // The browser may translate into a language layerling does not speak (#681); the page's language is set first
    // thing, so it does not translate a language into itself, and names people gave stay out of it (translate="no").
    <html lang="en" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <head>
        {/* First of all: a browser that refuses its storage throws wherever a setting is read. */}
        <script dangerouslySetInnerHTML={{ __html: STORAGE_STAND_IN_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_BOOT_SCRIPT }} />
        {/* Before any of React's scripts: a page rearranged by Translate must not crash it (#186). */}
        <script dangerouslySetInnerHTML={{ __html: DOM_MUTATION_GUARD_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: TOOLBAR_SIZE_BOOT_SCRIPT }} />
        {editorProfile ? (
          <script
            id={EDITOR_PROFILE_ELEMENT_ID}
            type="application/json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(editorProfile).replace(/</g, "\\u003c") }}
          />
        ) : null}
        <script dangerouslySetInnerHTML={{ __html: SIMPLE_MODE_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SHAPE_COLORS_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: VIEW_CUBE_POSITION_BOOT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: BRAND_LOGO_FAVICON_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INSTALL_PROMPT_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }} />
        <HtmlSettingsRestore />
        <PointerKind />
        <SpanishStaticIntro />
        {children}
        <ServiceWorkerRegistration />
        <DiagnoseStrip />
        <LanguageNotLoadedNotice />
        <NewVersionNotice />
      </body>
    </html>
  );
}

/**
 * The German half of the start page's text for search engines and link previews (the English half is StaticIntro in
 * page.tsx). The layout renders on the server only, so the German sentences it reads stay out of the JavaScript every
 * visitor loads; the page itself fetches them only for a German visitor (Antigravity round 31). In <noscript>, as
 * before: crawlers without JavaScript read it, a browser never draws it and Chrome's language guess does not see it (#191),
 * so it needs no mark against translation (the layout keeps the page translatable, #681).
 */
function SpanishStaticIntro() {
  const tr = (key: MessageKey) => ownBrandText("es", key, MESSAGES_ES[key] ?? MESSAGES_EN[key] ?? key);
  return (
    <noscript>
      <main className="visually-hidden">
        <section lang="es">
          <h2>{tr("welcome.teaserTitle")}</h2>
          <WelcomeGuideBody tr={tr} pictures={false} />
        </section>
      </main>
    </noscript>
  );
}
