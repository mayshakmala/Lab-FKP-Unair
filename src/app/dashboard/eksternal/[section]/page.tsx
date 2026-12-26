import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function EksternalSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="EKSTERNAL" section={params.section} />
}
