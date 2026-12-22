import { Suspense } from "react";
import { Workspace } from "@/src/components/dashboard/workspace";

type Props = { searchParams: Promise<{ view?: string | string[] }> };

async function InitialWorkspace({ searchParams }: Props) {
  const { view } = await searchParams;
  return <Workspace initialView={view === "projects" ? "projects" : "home"} />;
}

export default function Home({ searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <InitialWorkspace searchParams={searchParams} />
    </Suspense>
  );
}
