require("dotenv").config();
const bcrypt = require("bcrypt");
const {
  sequelize,
  User,
  Category,
  SavingTarget,
  Transaction,
  RecurringPlan,
  MonthlyBudget,
} = require("./models");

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
  await sequelize.authenticate();
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
  const demoPasswordHash = await bcrypt.hash("Savers123!", rounds);

  await User.findOrCreate({
    where: { email: "standard@savers.app" },
    defaults: {
      id: IDS.userStandard,
      name: "Ridho Faiq",
      email: "standard@savers.app",
      passwordHash: demoPasswordHash,
      role: "STANDARD",
      isActive: true,
      preferences: { currency: "IDR", theme: "light" },
    },
  });

  await User.findOrCreate({
    where: { email: "pro@savers.app" },
    defaults: {
      id: IDS.userPro,
      name: "Aulia Rahman",
      email: "pro@savers.app",
      passwordHash: demoPasswordHash,
      role: "PRO",
      isActive: true,
      preferences: { currency: "IDR", theme: "dark" },
    },
  });

  const categories = [
    { id: IDS.catSavingEmergency, userId: null, name: "Dana Darurat", type: "SAVING", icon: "savings", colorHex: "#2B54A3", metadata: { bawaan: true } },
    { id: IDS.catExpenseFood, userId: null, name: "Makanan", type: "EXPENSE", icon: "restaurant", colorHex: "#B3261E", metadata: { bawaan: true } },
    { id: IDS.catIncomeSalary, userId: null, name: "Gaji & Pendapatan", type: "INCOME", icon: "payments", colorHex: "#15803D", metadata: { bawaan: true } },
    { id: IDS.catSavingEducation, userId: null, name: "Pendidikan", type: "SAVING", icon: "school", colorHex: "#0369A1", metadata: { bawaan: true } },
    { id: IDS.catExpenseTransport, userId: null, name: "Transportasi Umum", type: "EXPENSE", icon: "directions_bus", colorHex: "#0F766E", metadata: { bawaan: true } },
    { id: IDS.catCustomStdPhoto, userId: IDS.userStandard, name: "Fotografi", type: "EXPENSE", icon: "photo_camera", colorHex: "#146C2E", metadata: { batas: 500000 } },
    { id: IDS.catCustomProWork, userId: IDS.userPro, name: "Tabungan Kerja", type: "SAVING", icon: "laptop_mac", colorHex: "#1D4ED8", metadata: { prioritas: "PRO" } },
    { id: IDS.catCustomProTransport, userId: IDS.userPro, name: "Transportasi", type: "EXPENSE", icon: "directions_bus", colorHex: "#0F766E", metadata: { batas: 600000 } },
  ];

  for (const cat of categories) {
    await Category.findOrCreate({ where: { id: cat.id }, defaults: cat });
  }

  await SavingTarget.findOrCreate({
    where: { id: IDS.targetStdEmergency },
    defaults: {
      id: IDS.targetStdEmergency,
      userId: IDS.userStandard,
      categoryId: IDS.catSavingEmergency,
      title: "Dana Darurat",
      targetAmount: "15000000.00",
      currentAmount: "500000.00",
      deadline: "2027-12-31",
      status: "ACTIVE",
      customFields: { prioritas: "Tinggi", catatan_khusus: "Dana 6 bulan" },
    },
  });

  await SavingTarget.findOrCreate({
    where: { id: IDS.targetProLaptop },
    defaults: {
      id: IDS.targetProLaptop,
      userId: IDS.userPro,
      categoryId: IDS.catCustomProWork,
      title: "Laptop Kerja",
      targetAmount: "20000000.00",
      currentAmount: "1000000.00",
      deadline: "2027-06-30",
      status: "ACTIVE",
      customFields: { prioritas: "Sedang" },
    },
  });

  await SavingTarget.findOrCreate({
    where: { id: IDS.targetProHoliday },
    defaults: {
      id: IDS.targetProHoliday,
      userId: IDS.userPro,
      categoryId: IDS.catSavingEmergency,
      title: "Dana Liburan",
      targetAmount: "8000000.00",
      currentAmount: "0.00",
      deadline: "2027-09-30",
      status: "ACTIVE",
      customFields: { prioritas: "Rendah" },
    },
  });

  const now = new Date();
  const transactions = [
    { id: IDS.trxStdDeposit, userId: IDS.userStandard, targetId: IDS.targetStdEmergency, categoryId: IDS.catSavingEmergency, type: "DEPOSIT", amount: "500000.00", note: "Setoran dana darurat awal", transactionDate: now, extraAttributes: { metode: "QRIS" } },
    { id: IDS.trxStdExpense, userId: IDS.userStandard, targetId: null, categoryId: IDS.catCustomStdPhoto, type: "EXPENSE", amount: "35000.00", note: "Cetak foto tugas", transactionDate: now, extraAttributes: { metode: "Tunai" } },
    { id: IDS.trxStdIncome, userId: IDS.userStandard, targetId: null, categoryId: IDS.catIncomeSalary, type: "INCOME", amount: "2500000.00", note: "Uang bulanan & freelance", transactionDate: now, extraAttributes: { metode: "Transfer" } },
    { id: IDS.trxProDeposit, userId: IDS.userPro, targetId: IDS.targetProLaptop, categoryId: IDS.catCustomProWork, type: "DEPOSIT", amount: "1000000.00", note: "Setoran laptop kerja", transactionDate: now, extraAttributes: { metode: "Transfer" } },
    { id: IDS.trxProExpense, userId: IDS.userPro, targetId: null, categoryId: IDS.catExpenseFood, type: "EXPENSE", amount: "450000.00", note: "Belanja makan mingguan", transactionDate: now, extraAttributes: { metode: "QRIS", lokasi: "Kantin UMY" } },
  ];

  for (const trx of transactions) {
    await Transaction.findOrCreate({ where: { id: trx.id }, defaults: trx });
  }

  await RecurringPlan.findOrCreate({
    where: { id: IDS.planProLaptop },
    defaults: {
      id: IDS.planProLaptop,
      userId: IDS.userPro,
      targetId: IDS.targetProLaptop,
      title: "Setoran Laptop",
      amount: "500000.00",
      frequency: "MONTHLY",
      nextRunDate: "2027-01-28",
      isActive: true,
      scheduleConfig: { tgl: 28, remind: true },
    },
  });

  await RecurringPlan.findOrCreate({
    where: { id: IDS.planProHoliday },
    defaults: {
      id: IDS.planProHoliday,
      userId: IDS.userPro,
      targetId: IDS.targetProHoliday,
      title: "Setoran Liburan",
      amount: "150000.00",
      frequency: "WEEKLY",
      nextRunDate: "2027-01-04",
      isActive: true,
      scheduleConfig: { hari: "Senin" },
    },
  });

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  await MonthlyBudget.findOrCreate({
    where: { id: IDS.budgetProFood },
    defaults: {
      id: IDS.budgetProFood,
      userId: IDS.userPro,
      categoryId: IDS.catExpenseFood,
      periodMonth: currentMonth,
      periodYear: currentYear,
      limitAmount: "1500000.00",
      alertRules: { warning_percent: 80, critical_percent: 100 },
    },
  });

  await MonthlyBudget.findOrCreate({
    where: { id: IDS.budgetProTransport },
    defaults: {
      id: IDS.budgetProTransport,
      userId: IDS.userPro,
      categoryId: IDS.catCustomProTransport,
      periodMonth: currentMonth,
      periodYear: currentYear,
      limitAmount: "600000.00",
      alertRules: { warning_percent: 75, critical_percent: 95 },
    },
  });

  console.log("Seed Savers (Sequelize) selesai! Demo: standard@savers.app & pro@savers.app (Savers123!)");
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await sequelize.close();
  });
