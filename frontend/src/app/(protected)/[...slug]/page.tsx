import { notFound } from "next/navigation";

import ModulePage, {
  moduleDefinitions,
} from "@/features/modules/module-page";

export default async function ProtectedModuleRoute({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const definition = moduleDefinitions[slug.join("/")];

  if (!definition) {
    notFound();
  }

  return <ModulePage definition={definition} />;
}
