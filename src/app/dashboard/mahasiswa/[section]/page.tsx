import RoleView from "@/components/lab/RoleView"

export const dynamic = "force-dynamic"

export default function MahasiswaSectionPage({
  params,
}: {
  params: { section: string }
}) {
  return <RoleView role="MAHASISWA" section={params.section} />
}
