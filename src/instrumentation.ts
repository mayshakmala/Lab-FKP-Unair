// Dijalankan sekali saat server menyala
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startReminders } = await import("@/lib/reminders")
    startReminders()
  }
}
