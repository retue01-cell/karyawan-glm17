"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Loader2 } from "lucide-react";
import { useSettings } from "@/hooks/use-portal";

/**
 * Splash screen yang menampilkan logo + nama perusahaan
 * sebelum aplikasi muncul. Fade out setelah settings dimuat.
 */
export function SplashScreen({ children }: { children: React.ReactNode }) {
  const { data: settings, isLoading } = useSettings();
  const [showSplash, setShowSplash] = useState(true);

  const companyName = settings?.company_name || "Portal Karyawan";
  const companyLogo = settings?.company_logo;

  useEffect(() => {
    // Tampilkan splash minimal 1.2 detik untuk efek smooth
    if (!isLoading) {
      const timer = setTimeout(() => setShowSplash(false), 1200);
      return () => clearTimeout(timer);
    }
  }, [isLoading]);

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50/40 to-background dark:from-amber-950/30 dark:via-orange-950/20 dark:to-background"
          >
            {/* Decorative blurs */}
            <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-200/40 dark:bg-amber-500/10 blur-3xl" />
            <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-orange-200/30 dark:bg-orange-500/10 blur-3xl" />

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="relative flex flex-col items-center gap-4"
            >
              {companyLogo ? (
                <motion.div
                  initial={{ rotate: -10, scale: 0.8 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="h-20 w-20 rounded-2xl bg-white dark:bg-card shadow-xl overflow-hidden ring-2 ring-amber-200"
                >
                  <img src={companyLogo} alt={companyName} className="h-full w-full object-cover" />
                </motion.div>
              ) : (
                <motion.div
                  initial={{ rotate: -10, scale: 0.8 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xl"
                >
                  <Building2 className="h-10 w-10" />
                </motion.div>
              )}

              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-center"
              >
                <h1 className="text-2xl font-bold tracking-tight">{companyName}</h1>
                <p className="text-sm text-muted-foreground mt-1">Portal Karyawan</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.5 }}
                className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Memuat aplikasi...</span>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Konten aplikasi selalu di-render, hanya di-overlay oleh splash */}
      <div className={showSplash ? "opacity-0 pointer-events-none" : "opacity-100 transition-opacity duration-500"}>
        {children}
      </div>
    </>
  );
}
