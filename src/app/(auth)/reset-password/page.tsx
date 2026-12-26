import ResetPasswordForm from "./ResetPasswordForm"

export const dynamic = "force-dynamic"

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: { identity?: string; dev?: string }
}) {
  return (
    <ResetPasswordForm
      identity={searchParams.identity ?? ""}
      initialDevCode={searchParams.dev ?? ""}
    />
  )
}
