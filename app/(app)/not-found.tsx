import type { Metadata } from "next";
import Link from "next/link";
import { StateMessage } from "@/components/StateMessage";
import { t } from "@/lib/strings";

export const metadata: Metadata = { title: t.state.notFoundTitle, robots: { index: false, follow: false } };

/**
 * A missing level, subject or discussion. The layout of this group already
 * draws the header and the footer, so this is the message alone; the root
 * not-found page wraps the same message in the shell for any other address.
 */
export default function NotFound() {
  return (
    <main>
      <StateMessage code="404" title={t.state.notFoundTitle} body={t.state.notFoundBody}>
        <Link href="/" className="dq-link text-sm">
          {t.state.goHome}
        </Link>
      </StateMessage>
    </main>
  );
}
