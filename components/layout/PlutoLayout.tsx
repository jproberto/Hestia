"use client";

import { ReactNode } from "react";
import { ModuleLayout } from "@/components/layout/ModuleLayout";

export interface PlutoLayoutProps {
  pageTitle?: string;
  pageSubtitle?: string;
  /** Repasse do slot `headerActions` do ModuleLayout (linha do h1 — DT-P9). */
  headerActions?: ReactNode;
  children: ReactNode;
}

export function PlutoLayout({ pageTitle, pageSubtitle, headerActions, children }: PlutoLayoutProps) {
  const plutoNavItems = [
    { href: "/pluto/transactions", label: "Lançamentos" },
    { href: "/pluto/budget", label: "Orçamento Anual" },
    { href: "/pluto/months", label: "Meses e Períodos" },
  ];

  return (
    <ModuleLayout
      mascot="/mascots/pluto.png"
      moduleName="Pluto"
      color="#35472D"
      navItems={plutoNavItems}
      pageTitle={pageTitle}
      pageSubtitle={pageSubtitle}
      headerActions={headerActions}
    >
      {children}
    </ModuleLayout>
  );
}