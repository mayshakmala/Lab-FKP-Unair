import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function DosenSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="DOSEN" section={params.section} />
}
