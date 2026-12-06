import { Link, useLocation } from "react-router-dom";
import { Calculator, Sun, Moon, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

export function Navbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const location = useLocation();
  const [mounted, setMounted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleToggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition || prefersReducedMotion) {
      document.documentElement.classList.add("theme-transitioning");
      setTheme(nextTheme);
      window.setTimeout(() => {
        document.documentElement.classList.remove("theme-transitioning");
      }, 300);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
    });

    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 480,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  };

  const navLinks = [
    { name: "Kalkulator", href: "/" },
    { name: "Cek Jangkauan", href: "/jangkauan" },
    { name: "Panduan", href: "/panduan" },
    { name: "Tentang", href: "/tentang" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <nav aria-label="Utama" className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" onClick={() => setIsMenuOpen(false)}>
          <div className="bg-primary/10 p-2 rounded-md">
            <Calculator className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground">Simulasi KPR</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground mr-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.name}
                  to={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`transition-colors hover:text-primary relative group py-1 ${
                    isActive ? "text-primary font-semibold" : ""
                  }`}
                >
                  {link.name}
                  <span
                    className={`absolute -bottom-0.5 left-0 h-0.5 bg-primary transition-all ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleToggleTheme}
                className="rounded-md relative overflow-hidden"
                aria-label="Toggle theme"
              >
                {resolvedTheme === "dark" ? (
                  <span
                    key="sun"
                    className="inline-flex items-center justify-center animate-in spin-in-45 fade-in duration-200"
                  >
                    <Sun className="h-5 w-5 text-amber-400" aria-hidden="true" />
                  </span>
                ) : (
                  <span
                    key="moon"
                    className="inline-flex items-center justify-center animate-in spin-in-45 fade-in duration-200"
                  >
                    <Moon className="h-5 w-5 text-slate-700" aria-hidden="true" />
                  </span>
                )}
              </Button>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden rounded-md"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Toggle menu"
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="md:hidden border-t bg-background animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="container py-6 flex flex-col gap-2">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.name}
                  to={link.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setIsMenuOpen(false)}
                  className={`text-lg font-semibold py-2.5 transition-colors hover:text-primary block border-l-4 pl-4 rounded-r-sm ${
                    isActive
                      ? "border-primary text-primary bg-primary/5"
                      : "border-transparent hover:border-primary"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
