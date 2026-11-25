"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { navLinks, asset, pageHref } from "@/lib/site";
import { attachFlowPill } from "@/lib/flowPill";
import styles from "./Navbar.module.css";

// The top bar (update v6, file 04): the same look as the Beyond 360° Dashboard's bar: one long
// rounded "pill" with a dark, slightly frosted background and a soft border, the Beyondcy logo on
// the left, the menu in the middle with the ACTIVE page on a filled pill. When the page changes,
// that pill flows to the new item like liquid (lib/flowPill.js, the same module as the dashboard).
// No login button, profile or theme switch here (owner's decision): those stay dashboard-only.
// prefetch: passed on to the links. Only the 404 page sets it (to false); everywhere else Next.js decides.
export default function Navbar({ prefetch }) {
  // The site is exported with trailingSlash ("/about/"), the menu uses "/about": compare without the last "/".
  const pathname = usePathname().replace(/(.)\/$/, "$1");
  const [open, setOpen] = useState(false);
  const linksRef = useRef(null);
  const pillRef = useRef(null);

  // Tutup menu ponsel setiap kali pindah halaman.
  useEffect(() => setOpen(false), [pathname]);

  // Sudah digulir? → tampilkan gradasi di belakang navbar.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Tutup menu dengan tombol Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The flowing pill: placed at once when the bar appears, then it flows whenever the active
  // page changes (a click, a link in the page, the browser's back and forward buttons).
  useEffect(() => {
    pillRef.current = attachFlowPill(linksRef.current, { pillClass: styles.pill });
    return () => {
      pillRef.current?.destroy();
      pillRef.current = null;
    };
  }, []);
  useEffect(() => {
    pillRef.current?.update();
  }, [pathname]);

  return (
    <>
      {/* Ponsel: lapisan di belakang menu yang terbuka; ketuk untuk menutup */}
      {open && <div className={styles.overlay} onClick={() => setOpen(false)} aria-hidden="true" />}

      {/* Gradasi gelap di belakang navbar: konten yang digulir menghilang halus
          sebelum sampai ke atas layar (tidak terlihat di atas navbar). */}
      <div className={`${styles.topFade} ${scrolled ? styles.topFadeOn : ""}`} aria-hidden="true" />

      <header className={styles.nav}>
        <Link href="/" prefetch={prefetch} className={styles.logo} aria-label="Beyondcy - Home">
          <Image src={asset("/brand/logo-wordmark.png")} alt="Beyondcy" width={733} height={156} priority />
        </Link>

        <nav ref={linksRef} className={styles.links} aria-label="Menu utama">
          {navLinks.map((l) => (
            <Link key={l.href} href={pageHref(l.href)} prefetch={prefetch} aria-current={pathname === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>

        <button className={styles.menuButton} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((v) => !v)}>
          <span className="sr-only">{open ? "Tutup menu" : "Buka menu"}</span>
          <span className={styles.bars} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        {/* Ponsel: menu turun dari bar, seperti menu di dashboard; halaman aktif di atas pil */}
        {open && (
          <nav id="mobile-menu" className={styles.mobileMenu} aria-label="Menu ponsel">
            {navLinks.map((l) => (
              <Link key={l.href} href={pageHref(l.href)} prefetch={prefetch} aria-current={pathname === l.href ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
