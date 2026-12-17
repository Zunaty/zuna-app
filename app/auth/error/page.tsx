import Link from "next/link";

import { PageEnter } from "@/components/motion/page-enter";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { resolveAuthErrorMessage } from "@/lib/auth/auth-error";

type AuthErrorPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AuthErrorPage({ searchParams }: AuthErrorPageProps) {
  const { error } = await searchParams;
  const message = resolveAuthErrorMessage(error);

  return (
    <PageShell narrow>
      <PageEnter header={{ eyebrow: "Account", title: "Authentication error", description: message }}>
        <Button asChild>
          <Link href="/auth/login">Try again</Link>
        </Button>
      </PageEnter>
    </PageShell>
  );
}
