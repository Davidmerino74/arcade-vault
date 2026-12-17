import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UsernameForm } from "@/components/auth/username-form";
import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

async function NameContent({
  searchParams,
}: Pick<PageProps<"/auth/nombre">, "searchParams">) {
  const { next } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : null);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/auth");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (profile) redirect(target);
  return <UsernameForm next={target} />;
}

export default function NamePage(props: PageProps<"/auth/nombre">) {
  return (
    <Suspense fallback={null}>
      <NameContent searchParams={props.searchParams} />
    </Suspense>
  );
}
