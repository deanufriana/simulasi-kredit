import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import React from "react";
import { useLocation } from "react-router-dom";

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />
      <main className="flex-1 overflow-x-clip">
        <div
          key={location.pathname}
          className="animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
