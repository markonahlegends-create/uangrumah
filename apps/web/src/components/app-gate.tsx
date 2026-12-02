"use client";

import type { ReactNode } from "react";
import { AuthScreen } from "./auth-screen";
import { useFinance } from "./finance-provider";

export function AppGate({ children }: { children: ReactNode }) {
  const { authStatus } = useFinance();
  if (authStatus !== "ready") return <AuthScreen />;
  return children;
}
