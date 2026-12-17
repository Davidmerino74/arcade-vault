import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { AUTH_ERRORS } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/server";

async function AuthContent({
  searchParams,
}: Pick<PageProps<"/auth">, "searchParams">) {
  const { tab, error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", data.claims.sub)
      .maybeSingle();
    redirect(profile || profileError ? "/biblioteca" : "/auth/nombre");
  }
  // Cualquier valor distinto de "registro" abre "INICIAR SESIÓN"
  return (
    <AuthForm
      initialTab={tab === "registro" ? "up" : "in"}
      initialError={error === "enlace" ? AUTH_ERRORS.link : null}
    />
  );
}

export default function AuthPage(props: PageProps<"/auth">) {
  return (
    <Suspense fallback={null}>
      <AuthContent searchParams={props.searchParams} />
    </Suspense>
  );
}
