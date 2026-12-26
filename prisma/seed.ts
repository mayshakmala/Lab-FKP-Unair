import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

const staffAccounts = [
  {
    username: "dosen001",
    name: "Dosen Pembimbing",
    email: "dosen@fpk.unair.ac.id",
    phone: "081234567895",
    role: "DOSEN",
    institution: "Fakultas Perikanan dan Kelautan",
    isFPK: true,
  },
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

const labs = [
  { code: "A-106", name: "Laboratorium Pendidikan Bioteknologi" },
  { code: "B-101", name: "Laboratorium Nutrisi" },
  { code: "B-102", name: "Laboratorium Pakan Alami" },
  { code: "B-103", name: "Laboratorium Anatomi dan Budidaya" },
  { code: "B-202", name: "Laboratorium Pengolahan Ikan" },
  { code: "B-205", name: "Laboratorium Kimia dan Analisis" },
  { code: "C-401", name: "Laboratorium Mikrobiologi" },
]

// Jumlah unit dan lab tempatnya masih data contoh. Sesuaikan dengan inventaris asli.
const equipmentList = [
  {
    name: "Mikroskop Binokuler",
    category: "Peralatan optik",
    prefix: "MKS",
    lab: "B-205",
    total: 8,
    photoUrl:
      "https://images.unsplash.com/photo-1602052577122-f73b9710adba?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "Gelas Beker 500 ml",
    category: "Peralatan gelas",
    prefix: "GLB",
    lab: "B-205",
    total: 24,
    photoUrl:
      "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "Timbangan Analitik",
    category: "Pengukuran",
    prefix: "TMB",
    lab: "B-205",
    total: 4,
    photoUrl:
      "https://images.unsplash.com/photo-1581093458791-9d42e3cbd0e0?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "pH Meter Digital",
    category: "Pengukuran",
    prefix: "PHM",
    lab: "B-205",
    total: 10,
    photoUrl:
      "https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=700&q=80",
  },
  {
    name: "Serok Ikan",
    category: "Budidaya Perairan",
    prefix: "SRK",
    lab: "B-103",
    total: 12,
    photoUrl:
      "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=700&q=80",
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

  for (const lab of labs) {
    await prisma.lab.upsert({
      where: { code: lab.code },
      update: { name: lab.name },
      create: lab,
    })
  }
  console.log(`✅ ${labs.length} lab siap`)

  for (const { prefix, total, lab, ...data } of equipmentList) {
    const equipment = await prisma.equipment.upsert({
      where: { name: data.name },
      update: {},
      create: data,
    })
    // Data lama belum punya lab. Yang sudah diatur Laboran tidak diubah.
    if (!equipment.labId) {
      const { id: labId } = await prisma.lab.findUniqueOrThrow({ where: { code: lab } })
      await prisma.equipment.update({ where: { id: equipment.id }, data: { labId } })
    }

    for (let i = 1; i <= total; i++) {
      const code = `${prefix}-${String(i).padStart(3, "0")}`
      await prisma.equipmentUnit.upsert({
        where: { code },
        update: {},
        create: { code, equipmentId: equipment.id },
      })
    }
  }
  console.log(`✅ ${equipmentList.length} jenis alat siap`)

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
