import CursorGlow from "@/components/CursorGlow";
import Navbar from "@/components/Navbar";

// Layout untuk website publik (Home, About, Work, Contact): semuanya memakai navbar.
// Halaman /login dan /reset-password sengaja berada di luar grup ini (app/(auth)): tanpa navbar
// dan tanpa cahaya kursor.
export default function SiteLayout({ children }) {
  return (
    <>
      {/* Cahaya interaktif: ikut kursor (desktop) / sentuhan jari (HP), di semua halaman publik */}
      <CursorGlow />
      <Navbar />
      {children}
    </>
  );
}
