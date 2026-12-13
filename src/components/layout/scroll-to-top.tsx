"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CaretUp as ChevronUp } from "@phosphor-icons/react";

export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const [footerPushUp, setFooterPushUp] = useState(0);

  useEffect(() => {
    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId !== null) return;

      rafId = window.requestAnimationFrame(() => {
        rafId = null;

        // Show button when user scrolls down 300px
        setIsVisible(window.scrollY > 300);

        // Detect footer collision to push button up via zero-lag GPU transform
        const footer = document.querySelector("footer, [data-slot='app-footer'], #esp-footer");
        if (footer) {
          const footerRect = footer.getBoundingClientRect();
          const windowHeight = window.innerHeight;

          // If the top of the footer is visible in the viewport
          if (footerRect.top < windowHeight) {
            setFooterPushUp(Math.max(0, Math.round(windowHeight - footerRect.top)));
          } else {
            setFooterPushUp(0);
          }
        } else {
          setFooterPushUp(0);
        }
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true, capture: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    handleScroll(); // Check on mount
    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
      window.removeEventListener("resize", handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <div
      className="fixed end-6 z-50 pointer-events-none select-none print:hidden"
      style={{
        bottom: "24px",
        transform: footerPushUp > 0 ? `translate3d(0, -${footerPushUp}px, 0)` : undefined,
        willChange: footerPushUp > 0 ? "transform" : "auto",
      }}
    >
      <AnimatePresence>
        {isVisible && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 16 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={scrollToTop}
            className="pointer-events-auto flex items-center justify-center w-12 h-12 rounded-full bg-background/80 dark:bg-card/90 backdrop-blur-xl border border-border/60 text-foreground shadow-[0_4px_14px_rgba(0,0,0,0.18)] hover:bg-primary hover:text-primary-foreground hover:border-primary hover:shadow-[0_6px_20px_rgba(var(--primary),0.35)] transition-all duration-150 cursor-pointer active:scale-95 group"
            aria-label="Scroll to top"
          >
            <ChevronUp className="size-6 stroke-[2]" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
