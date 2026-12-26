import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function KasubagSarprasSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="KASUBAG_SARPRAS" section={params.section} />
}
