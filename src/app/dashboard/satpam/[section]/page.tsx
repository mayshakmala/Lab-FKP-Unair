import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function SatpamSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="SATPAM" section={params.section} />
}
