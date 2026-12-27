-- CreateSchema
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STANDARD', 'PRO');
CREATE TYPE "CategoryType" AS ENUM ('INCOME', 'EXPENSE', 'SAVING');
CREATE TYPE "TargetStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'PAUSED');
CREATE TYPE "TransactionType" AS ENUM ('DEPOSIT', 'INCOME', 'EXPENSE');
CREATE TYPE "RecurringFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');

-- CreateTable: users
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STANDARD',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "preferences" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "users_email_key" UNIQUE ("email")
);

-- CreateTable: refresh_tokens
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "revoked_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "refresh_tokens_token_hash_key" UNIQUE ("token_hash"),
    CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable: categories
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "name" VARCHAR(80) NOT NULL,
    "type" "CategoryType" NOT NULL,
    "icon" VARCHAR(50),
    "color_hex" VARCHAR(10),
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable: saving_targets
CREATE TABLE "saving_targets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "target_amount" DECIMAL(15,2) NOT NULL,
    "current_amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "deadline" DATE NOT NULL,
    "status" "TargetStatus" NOT NULL DEFAULT 'ACTIVE',
    "custom_fields" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saving_targets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saving_targets_target_amount_check" CHECK ("target_amount" > 0),
    CONSTRAINT "saving_targets_current_amount_check" CHECK ("current_amount" >= 0),
    CONSTRAINT "saving_targets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "saving_targets_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable: transactions
CREATE TABLE "transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "target_id" UUID,
    "category_id" UUID NOT NULL,
    "type" "TransactionType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "note" TEXT,
    "transaction_date" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "extra_attributes" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "transactions_amount_check" CHECK ("amount" > 0),
    CONSTRAINT "transactions_deposit_target_check" CHECK (
        ("type" = 'DEPOSIT' AND "target_id" IS NOT NULL)
        OR ("type" <> 'DEPOSIT' AND "target_id" IS NULL)
    ),
    CONSTRAINT "transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "transactions_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "saving_targets"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable: recurring_plans
CREATE TABLE "recurring_plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "target_id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "frequency" "RecurringFrequency" NOT NULL,
    "next_run_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "schedule_config" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recurring_plans_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "recurring_plans_amount_check" CHECK ("amount" > 0),
    CONSTRAINT "recurring_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "recurring_plans_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "saving_targets"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable: monthly_budgets
CREATE TABLE "monthly_budgets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "period_month" INTEGER NOT NULL,
    "period_year" INTEGER NOT NULL,
    "limit_amount" DECIMAL(15,2) NOT NULL,
    "alert_rules" JSONB NOT NULL DEFAULT '{"warning_percent":80,"critical_percent":100}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_budgets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "monthly_budgets_period_month_check" CHECK ("period_month" BETWEEN 1 AND 12),
    CONSTRAINT "monthly_budgets_period_year_check" CHECK ("period_year" >= 2024),
    CONSTRAINT "monthly_budgets_limit_amount_check" CHECK ("limit_amount" > 0),
    CONSTRAINT "monthly_budgets_user_id_category_id_period_month_period_year_key" UNIQUE ("user_id", "category_id", "period_month", "period_year"),
    CONSTRAINT "monthly_budgets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "monthly_budgets_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Indexes
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");
CREATE INDEX "categories_user_id_idx" ON "categories"("user_id");
CREATE INDEX "categories_type_idx" ON "categories"("type");
CREATE INDEX "saving_targets_user_id_idx" ON "saving_targets"("user_id");
CREATE INDEX "saving_targets_user_id_status_idx" ON "saving_targets"("user_id", "status");
CREATE INDEX "transactions_user_id_transaction_date_idx" ON "transactions"("user_id", "transaction_date" DESC);
CREATE INDEX "transactions_target_id_idx" ON "transactions"("target_id");
CREATE INDEX "transactions_category_id_idx" ON "transactions"("category_id");
CREATE INDEX "recurring_plans_user_id_idx" ON "recurring_plans"("user_id");
CREATE INDEX "recurring_plans_target_id_idx" ON "recurring_plans"("target_id");
CREATE INDEX "monthly_budgets_user_id_period_year_period_month_idx" ON "monthly_budgets"("user_id", "period_year", "period_month");
