import { Outlet, createRootRoute, useRouter, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { StatusPage } from "@/components/layout/StatusPage";
import { ActionButton } from "@/components/shared/ActionButton";
import appCss from "../styles.css?url";
import { themeInitScript } from "../hooks/useTheme";

function NotFoundComponent() {
  return (
    <StatusPage
      code="Error 404"
      title="Page not found"
      message="This page does not exist or has been moved."
      actions={
        <ActionButton href="/" variant="accent">
          Go home
        </ActionButton>
      }
    />
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <StatusPage
      code="Error"
      title="This page did not load"
      message="Something went wrong on my end. Try again, or go back home."
      actions={
        <>
          <ActionButton
            variant="accent"
            arrow={false}
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Try again
          </ActionButton>
          <ActionButton href="/" variant="secondary">
            Go home
          </ActionButton>
        </>
      }
    />
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "Aditya Rai" },
      { name: "theme-color", content: "#ffffff", media: "(prefers-color-scheme: light)" },
      { name: "theme-color", content: "#000000", media: "(prefers-color-scheme: dark)" },
      { name: "color-scheme", content: "light dark" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
    scripts: [{ children: themeInitScript }],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-mode="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  // Required: nested routes render here. Removing <Outlet /> breaks all child routes.
  return <Outlet />;
}
