import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

const staffAccounts = [
  {
    username: "laboran001",
    name: "Pak Laboran",
    email: "laboran@fpk.unair.ac.id",
    phone: "081234567890",
    role: "LABORAN",
    institution: "Fakultas Perikanan dan Kelautan",
    isFPK: true,
  },
  {
    username: "satpam001",
    name: "Pak Satpam",
    email: "satpam@fpk.unair.ac.id",
    phone: "081234567891",
    role: "SATPAM",
    institution: "Fakultas Perikanan dan Kelautan",
    isFPK: true,
  },
  {
    username: "kasubag001",
    name: "Kasubag Sarpras",
    email: "kasubag@fpk.unair.ac.id",
    phone: "081234567892",
    role: "KASUBAG_SARPRAS",
    institution: "Fakultas Perikanan dan Kelautan",
    isFPK: true,
  },
  {
    username: "penjaga001",
    name: "Pak Nanto",
    email: "penjaga@fpk.unair.ac.id",
    phone: "081234567893",
    role: "PENJAGA_LAB",
    institution: "Fakultas Perikanan dan Kelautan",
    isFPK: true,
  },
  {
    username: "wadek001",
    name: "Wakil Dekan",
    email: "wadek@fpk.unair.ac.id",
    phone: "081234567894",
    role: "WADEK",
    institution: "Fakultas Perikanan dan Kelautan",
    isFPK: true,
  },
]

async function main() {
  console.log("🌱 Starting database seed...")

  const defaultPassword = process.env.STAFF_DEFAULT_PASSWORD || "staff123456"
  const passwordHash = await bcrypt.hash(defaultPassword, 12)

  for (const staff of staffAccounts) {
    const existing = await prisma.user.findUnique({
      where: { username: staff.username },
    })

    if (existing) {
      console.log(`⏭️  ${staff.username} already exists, skipping...`)
      continue
    }

    await prisma.user.create({
      data: {
        ...staff,
        passwordHash,
      },
    })

    console.log(`✅ Created ${staff.username} (${staff.role})`)
  }

  console.log("🎉 Seed completed!")
  console.log(`\nDefault password for all staff accounts: ${defaultPassword}`)
  console.log("\nStaff accounts:")
  staffAccounts.forEach((s) => {
    console.log(`  - ${s.username} (${s.role})`)
  })
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })