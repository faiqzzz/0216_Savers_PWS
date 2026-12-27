require("dotenv").config();
const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const IDS = {
  userStandard: "11111111-1111-4111-8111-111111110001",
  userPro: "22222222-2222-4222-8222-222222220002",
  catSavingEmergency: "c0000000-0000-4000-8000-000000000001",
  catExpenseFood: "c0000000-0000-4000-8000-000000000002",
  catIncomeSalary: "c0000000-0000-4000-8000-000000000003",
  catSavingEducation: "c0000000-0000-4000-8000-000000000004",
  catExpenseTransport: "c0000000-0000-4000-8000-000000000005",
  catCustomStdPhoto: "c1111111-1111-4111-8111-111111110003",
  catCustomProWork: "c2222222-2222-4222-8222-222222220004",
  catCustomProTransport: "c2222222-2222-4222-8222-222222220005",
  targetStdEmergency: "d1111111-1111-4111-8111-111111110001",
  targetProLaptop: "d2222222-2222-4222-8222-222222220002",
  targetProHoliday: "d2222222-2222-4222-8222-222222220003",
  trxStdDeposit: "e1111111-1111-4111-8111-111111110001",
  trxStdExpense: "e1111111-1111-4111-8111-111111110002",
  trxStdIncome: "e1111111-1111-4111-8111-111111110003",
  trxProDeposit: "e2222222-2222-4222-8222-222222220003",
  trxProExpense: "e2222222-2222-4222-8222-222222220004",
  planProLaptop: "f2222222-2222-4222-8222-222222220001",
  planProHoliday: "f2222222-2222-4222-8222-222222220002",
  budgetProFood: "b2222222-2222-4222-8222-222222220001",
  budgetProTransport: "b2222222-2222-4222-8222-222222220002",
};

async function main() {
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
  const demoPasswordHash = await bcrypt.hash("Savers123!", rounds);

  // 1. Seed Users (STANDARD & PRO sesuai SRS Subbab 2.6 & 6.3.1)
  await prisma.user.upsert({
    where: { email: "standard@savers.app" },
    update: {},
    create: {
      id: IDS.userStandard,
      name: "Ridho Faiq",
      email: "standard@savers.app",
      passwordHash: demoPasswordHash,
      role: "STANDARD",
      isActive: true,
      preferences: { currency: "IDR", theme: "light" },
    },
  });

  await prisma.user.upsert({
    where: { email: "pro@savers.app" },
    update: {},
    create: {
      id: IDS.userPro,
      name: "Aulia Rahman",
      email: "pro@savers.app",
      passwordHash: demoPasswordHash,
      role: "PRO",
      isActive: true,
      preferences: { currency: "IDR", theme: "dark" },
    },
  });

  // 2. Seed Built-in Categories (userId = null, read-only) & Personal Categories
  const categories = [
    {
      id: IDS.catSavingEmergency,
      userId: null,
      name: "Dana Darurat",
      type: "SAVING",
      icon: "savings",
      colorHex: "#2B54A3",
      metadata: { bawaan: true },
    },
    {
      id: IDS.catExpenseFood,
      userId: null,
      name: "Makanan",
      type: "EXPENSE",
      icon: "restaurant",
      colorHex: "#B3261E",
      metadata: { bawaan: true },
    },
    {
      id: IDS.catIncomeSalary,
      userId: null,
      name: "Gaji & Pendapatan",
      type: "INCOME",
      icon: "payments",
      colorHex: "#15803D",
      metadata: { bawaan: true },
    },
    {
      id: IDS.catSavingEducation,
      userId: null,
      name: "Pendidikan",
      type: "SAVING",
      icon: "school",
      colorHex: "#0369A1",
      metadata: { bawaan: true },
    },
    {
      id: IDS.catExpenseTransport,
      userId: null,
      name: "Transportasi Umum",
      type: "EXPENSE",
      icon: "directions_bus",
      colorHex: "#0F766E",
      metadata: { bawaan: true },
    },
    {
      id: IDS.catCustomStdPhoto,
      userId: IDS.userStandard,
      name: "Fotografi",
      type: "EXPENSE",
      icon: "photo_camera",
      colorHex: "#146C2E",
      metadata: { batas: 500000 },
    },
    {
      id: IDS.catCustomProWork,
      userId: IDS.userPro,
      name: "Tabungan Kerja",
      type: "SAVING",
      icon: "laptop_mac",
      colorHex: "#1D4ED8",
      metadata: { prioritas: "PRO" },
    },
    {
      id: IDS.catCustomProTransport,
      userId: IDS.userPro,
      name: "Transportasi",
      type: "EXPENSE",
      icon: "directions_bus",
      colorHex: "#0F766E",
      metadata: { batas: 600000 },
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: {},
      create: cat,
    });
  }

  // 3. Seed Saving Targets (konsisten dengan transaksi DEPOSIT seed)
  await prisma.savingTarget.upsert({
    where: { id: IDS.targetStdEmergency },
    update: {},
    create: {
      id: IDS.targetStdEmergency,
      userId: IDS.userStandard,
      categoryId: IDS.catSavingEmergency,
      title: "Dana Darurat",
      targetAmount: "15000000.00",
      currentAmount: "500000.00",
      deadline: new Date("2027-12-31"),
      status: "ACTIVE",
      customFields: { prioritas: "Tinggi", catatan_khusus: "Dana 6 bulan" },
    },
  });

  await prisma.savingTarget.upsert({
    where: { id: IDS.targetProLaptop },
    update: {},
    create: {
      id: IDS.targetProLaptop,
      userId: IDS.userPro,
      categoryId: IDS.catCustomProWork,
      title: "Laptop Kerja",
      targetAmount: "20000000.00",
      currentAmount: "1000000.00",
      deadline: new Date("2027-06-30"),
      status: "ACTIVE",
      customFields: { prioritas: "Sedang" },
    },
  });

  await prisma.savingTarget.upsert({
    where: { id: IDS.targetProHoliday },
    update: {},
    create: {
      id: IDS.targetProHoliday,
      userId: IDS.userPro,
      categoryId: IDS.catSavingEmergency,
      title: "Dana Liburan",
      targetAmount: "8000000.00",
      currentAmount: "0.00",
      deadline: new Date("2027-09-30"),
      status: "ACTIVE",
      customFields: { prioritas: "Rendah" },
    },
  });

  // 4. Seed Transactions
  const now = new Date();
  const transactions = [
    {
      id: IDS.trxStdDeposit,
      userId: IDS.userStandard,
      targetId: IDS.targetStdEmergency,
      categoryId: IDS.catSavingEmergency,
      type: "DEPOSIT",
      amount: "500000.00",
      note: "Setoran dana darurat awal",
      transactionDate: now,
      extraAttributes: { metode: "QRIS" },
    },
    {
      id: IDS.trxStdExpense,
      userId: IDS.userStandard,
      targetId: null,
      categoryId: IDS.catCustomStdPhoto,
      type: "EXPENSE",
      amount: "35000.00",
      note: "Cetak foto tugas",
      transactionDate: now,
      extraAttributes: { metode: "Tunai" },
    },
    {
      id: IDS.trxStdIncome,
      userId: IDS.userStandard,
      targetId: null,
      categoryId: IDS.catIncomeSalary,
      type: "INCOME",
      amount: "2500000.00",
      note: "Uang bulanan & freelance",
      transactionDate: now,
      extraAttributes: { metode: "Transfer" },
    },
    {
      id: IDS.trxProDeposit,
      userId: IDS.userPro,
      targetId: IDS.targetProLaptop,
      categoryId: IDS.catCustomProWork,
      type: "DEPOSIT",
      amount: "1000000.00",
      note: "Setoran laptop kerja",
      transactionDate: now,
      extraAttributes: { metode: "Transfer" },
    },
    {
      id: IDS.trxProExpense,
      userId: IDS.userPro,
      targetId: null,
      categoryId: IDS.catExpenseFood,
      type: "EXPENSE",
      amount: "450000.00",
      note: "Belanja makan mingguan",
      transactionDate: now,
      extraAttributes: { metode: "QRIS", lokasi: "Kantin UMY" },
    },
  ];

  for (const trx of transactions) {
    await prisma.transaction.upsert({
      where: { id: trx.id },
      update: {},
      create: trx,
    });
  }

  // 5. Seed Recurring Plans (PRO)
  await prisma.recurringPlan.upsert({
    where: { id: IDS.planProLaptop },
    update: {},
    create: {
      id: IDS.planProLaptop,
      userId: IDS.userPro,
      targetId: IDS.targetProLaptop,
      title: "Setoran Laptop",
      amount: "500000.00",
      frequency: "MONTHLY",
      nextRunDate: new Date("2027-01-28"),
      isActive: true,
      scheduleConfig: { tgl: 28, remind: true },
    },
  });

  await prisma.recurringPlan.upsert({
    where: { id: IDS.planProHoliday },
    update: {},
    create: {
      id: IDS.planProHoliday,
      userId: IDS.userPro,
      targetId: IDS.targetProHoliday,
      title: "Setoran Liburan",
      amount: "150000.00",
      frequency: "WEEKLY",
      nextRunDate: new Date("2027-01-04"),
      isActive: true,
      scheduleConfig: { hari: "Senin" },
    },
  });

  // 6. Seed Monthly Budgets (PRO)
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  await prisma.monthlyBudget.upsert({
    where: { id: IDS.budgetProFood },
    update: {},
    create: {
      id: IDS.budgetProFood,
      userId: IDS.userPro,
      categoryId: IDS.catExpenseFood,
      periodMonth: currentMonth,
      periodYear: currentYear,
      limitAmount: "1500000.00",
      alertRules: { warning_percent: 80, critical_percent: 100 },
    },
  });

  await prisma.monthlyBudget.upsert({
    where: { id: IDS.budgetProTransport },
    update: {},
    create: {
      id: IDS.budgetProTransport,
      userId: IDS.userPro,
      categoryId: IDS.catCustomProTransport,
      periodMonth: currentMonth,
      periodYear: currentYear,
      limitAmount: "600000.00",
      alertRules: { warning_percent: 75, critical_percent: 95 },
    },
  });

  console.log("Seed Savers selesai! Demo accounts: standard@savers.app & pro@savers.app (password: Savers123!)");
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
