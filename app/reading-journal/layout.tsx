import type { Metadata } from "next";
import { ReadingJournalTransitionProvider } from "./components/book-transition-context";

export const metadata: Metadata = {
  title: "Books",
};

export default function ReadingJournalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReadingJournalTransitionProvider>
      <div className="journal-paper">{children}</div>
    </ReadingJournalTransitionProvider>
  );
}
