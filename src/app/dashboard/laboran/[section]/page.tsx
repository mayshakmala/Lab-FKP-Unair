import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function LaboranSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="LABORAN" section={params.section} />
}
