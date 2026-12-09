import { AppShell } from "@/components/AppShell";
import NotFoundMessage, { metadata } from "./(app)/not-found";

export { metadata };

/** An address no page answers. Pages inside the app's own layout use the message without the shell. */
export default function NotFound() {
  return (
    <AppShell>
      <NotFoundMessage />
    </AppShell>
  );
}
