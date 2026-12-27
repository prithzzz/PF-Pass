"use client";

import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { VerificationFlag } from "@/types";

interface VerificationContextValue {
  flags: VerificationFlag[] | null;
  setFlags: Dispatch<SetStateAction<VerificationFlag[] | null>>;
}

const VerificationContext = createContext<VerificationContextValue | null>(null);

export function VerificationProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<VerificationFlag[] | null>(null);

  return (
    <VerificationContext.Provider value={{ flags, setFlags }}>
      {children}
    </VerificationContext.Provider>
  );
}

export function useVerification() {
  const context = useContext(VerificationContext);
  if (!context) {
    throw new Error(
      "useVerification must be used within a VerificationProvider.",
    );
  }
  return context;
}
