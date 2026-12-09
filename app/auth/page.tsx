import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

async function AuthContent({ searchParams }: Pick<PageProps<"/auth">, "searchParams">) {
  const { tab } = await searchParams;
  // Cualquier valor distinto de "registro" abre "INICIAR SESIÓN"
  const initialTab = tab === "registro" ? "up" : "in";
  return <AuthForm initialTab={initialTab} />;
}

export default function AuthPage(props: PageProps<"/auth">) {
  return (
    <Suspense fallback={null}>
      <AuthContent searchParams={props.searchParams} />
    </Suspense>
  );
}
