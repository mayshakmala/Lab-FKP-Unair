import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function PenjagaLabSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="PENJAGA_LAB" section={params.section} />
}
