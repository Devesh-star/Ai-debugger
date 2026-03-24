"use client";
// /login just redirects to home — handles error display
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

function LoginRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  useEffect(() => {
    // Redirect to home page, carrying the error param
    router.replace(error ? `/?error=${error}` : "/");
  }, [error, router]);

  return (
    <div style={{ minHeight: "100vh", background: "hsl(224,71%,4%)", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
      Redirecting...
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "hsl(224,71%,4%)" }} />}>
      <LoginRedirect />
    </Suspense>
  );
}
