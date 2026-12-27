const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
    },
    passwordHash: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: "password_hash",
    },
    role: {
      type: DataTypes.ENUM("STANDARD", "PRO"),
      allowNull: false,
      defaultValue: "STANDARD",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active",
    },
    preferences: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "users",
    timestamps: false,
    underscored: true,
  }
);

const RefreshToken = sequelize.define(
  "RefreshToken",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    tokenHash: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      field: "token_hash",
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expires_at",
    },
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "revoked_at",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "refresh_tokens",
    timestamps: false,
    underscored: true,
  }
);

const Category = sequelize.define(
  "Category",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "user_id",
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM("INCOME", "EXPENSE", "SAVING"),
      allowNull: false,
    },
    icon: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    colorHex: {
      type: DataTypes.STRING(10),
      allowNull: true,
      field: "color_hex",
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "categories",
    timestamps: false,
    underscored: true,
  }
);

const SavingTarget = sequelize.define(
  "SavingTarget",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "category_id",
    },
    title: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    targetAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      field: "target_amount",
    },
    currentAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
      field: "current_amount",
    },
    deadline: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("ACTIVE", "COMPLETED", "PAUSED"),
      allowNull: false,
      defaultValue: "ACTIVE",
    },
    customFields: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      field: "custom_fields",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "saving_targets",
    timestamps: false,
    underscored: true,
  }
);

const Transaction = sequelize.define(
  "Transaction",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    targetId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "target_id",
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "category_id",
    },
    type: {
      type: DataTypes.ENUM("DEPOSIT", "INCOME", "EXPENSE"),
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    transactionDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "transaction_date",
    },
    extraAttributes: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      field: "extra_attributes",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "transactions",
    timestamps: false,
    underscored: true,
  }
);

const RecurringPlan = sequelize.define(
  "RecurringPlan",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    targetId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "target_id",
    },
    title: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    frequency: {
      type: DataTypes.ENUM("DAILY", "WEEKLY", "MONTHLY"),
      allowNull: false,
    },
    nextRunDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "next_run_date",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active",
    },
    scheduleConfig: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      field: "schedule_config",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "recurring_plans",
    timestamps: false,
    underscored: true,
  }
);

const MonthlyBudget = sequelize.define(
  "MonthlyBudget",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "category_id",
    },
    periodMonth: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "period_month",
    },
    periodYear: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "period_year",
    },
    limitAmount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      field: "limit_amount",
    },
    alertRules: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: { warning_percent: 80, critical_percent: 100 },
      field: "alert_rules",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    tableName: "monthly_budgets",
    timestamps: false,
    underscored: true,
  }
);

// ================= RELASI ANTAR ENTITAS (11 FOREIGN KEY SESUAI SRS SAVERS) =================
User.hasMany(RefreshToken, { foreignKey: "userId", as: "refreshTokens", onDelete: "CASCADE" });
RefreshToken.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(Category, { foreignKey: "userId", as: "categories", onDelete: "CASCADE" });
Category.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(SavingTarget, { foreignKey: "userId", as: "savingTargets", onDelete: "CASCADE" });
SavingTarget.belongsTo(User, { foreignKey: "userId", as: "user" });

Category.hasMany(SavingTarget, { foreignKey: "categoryId", as: "savingTargets", onDelete: "RESTRICT" });
SavingTarget.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

User.hasMany(Transaction, { foreignKey: "userId", as: "transactions", onDelete: "CASCADE" });
Transaction.belongsTo(User, { foreignKey: "userId", as: "user" });

SavingTarget.hasMany(Transaction, { foreignKey: "targetId", as: "transactions", onDelete: "RESTRICT" });
Transaction.belongsTo(SavingTarget, { foreignKey: "targetId", as: "target" });

Category.hasMany(Transaction, { foreignKey: "categoryId", as: "transactions", onDelete: "RESTRICT" });
Transaction.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

User.hasMany(RecurringPlan, { foreignKey: "userId", as: "recurringPlans", onDelete: "CASCADE" });
RecurringPlan.belongsTo(User, { foreignKey: "userId", as: "user" });

SavingTarget.hasMany(RecurringPlan, { foreignKey: "targetId", as: "recurringPlans", onDelete: "CASCADE" });
RecurringPlan.belongsTo(SavingTarget, { foreignKey: "targetId", as: "target" });

User.hasMany(MonthlyBudget, { foreignKey: "userId", as: "monthlyBudgets", onDelete: "CASCADE" });
MonthlyBudget.belongsTo(User, { foreignKey: "userId", as: "user" });

Category.hasMany(MonthlyBudget, { foreignKey: "categoryId", as: "monthlyBudgets", onDelete: "RESTRICT" });
MonthlyBudget.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

module.exports = {
  sequelize,
  User,
  RefreshToken,
  Category,
  SavingTarget,
  Transaction,
  RecurringPlan,
  MonthlyBudget,
};
