import Image from "next/image";
import { asset } from "@/lib/site";
import styles from "./auth.module.css";

// The sign-in pages (update v6, file 05): /login and /reset-password, the ONE login for the
// Beyondcy Tracker and the Beyond 360° Dashboard. They sit outside the (site) group on purpose:
// no navbar and no cursor glow, only the animated background, the frosted card and the © line.
// Nothing in the portfolio links here (owner's decision): the Tracker and the Dashboard send
// signed-out visitors to /login/?next=<the page they opened>.
export const metadata = {
  robots: { index: false, follow: false },
};

const BLOBS = ["blobA", "blobB", "blobC", "blobD", "blobE", "blobF", "blobG"];

export default function AuthLayout({ children }) {
  return (
    <div className={styles.page}>
      <div className={styles.bg} aria-hidden="true">
        {BLOBS.map((b) => (
          <span key={b} className={`${styles.blob} ${styles[b]}`} />
        ))}
      </div>
      <main className={styles.scroll}>
        <div className={styles.card}>
          <Image className={styles.logo} src={asset("/brand/logo-wordmark.png")} alt="Beyondcy" width={733} height={156} priority />
          {children}
        </div>
        <p className={styles.foot}>© {new Date().getFullYear()} Beyondcy Kreatif Global</p>
      </main>
    </div>
  );
}
