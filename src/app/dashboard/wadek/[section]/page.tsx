import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function WadekSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="WADEK" section={params.section} />
}
