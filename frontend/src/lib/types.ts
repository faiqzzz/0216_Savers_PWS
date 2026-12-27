export type UserRole = "STANDARD" | "PRO";
export type CategoryType = "INCOME" | "EXPENSE" | "SAVING";
export type TransactionType = "DEPOSIT" | "INCOME" | "EXPENSE";
export type TargetStatus = "ACTIVE" | "COMPLETED" | "PAUSED";
export type RecurringFrequency = "DAILY" | "WEEKLY" | "MONTHLY";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  preferences?: Record<string, unknown>;
}

export interface CategoryItem {
  id: string;
  name: string;
  type: CategoryType;
  icon?: string | null;
  color_hex?: string | null;
  is_builtin: boolean;
  metadata?: Record<string, unknown>;
}

export interface TargetItem {
  id: string;
  category_id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  remaining_amount: number;
  progress_percent: number;
  deadline: string;
  status: TargetStatus;
  custom_fields?: Record<string, unknown>;
  category?: { id: string; name: string; color_hex?: string | null };
}

export interface TransactionItem {
  id: string;
  type: TransactionType;
  amount: number;
  note: string | null;
  transaction_date: string;
  extra_attributes?: Record<string, unknown>;
  category?: { id: string; name: string; type: CategoryType };
  target?: { id: string; title: string; status: TargetStatus } | null;
}

export interface BudgetItem {
  id: string;
  category_id: string;
  period_month: number;
  period_year: number;
  limit_amount: number;
  spent_amount: number;
  remaining_amount: number;
  usage_percent: number;
  progress_bar_percent: number;
  alert_status: "NORMAL" | "WARNING" | "CRITICAL";
  alert_rules: { warning_percent: number; critical_percent: number };
  category?: { id: string; name: string };
}

export interface RecurringPlanItem {
  id: string;
  target_id: string;
  title: string;
  amount: number;
  frequency: RecurringFrequency;
  next_run_date: string;
  is_overdue: boolean;
  is_active: boolean;
  target?: { id: string; title: string; status: TargetStatus };
}

export interface DashboardData {
  role: UserRole;
  period: { month: number; year: number; timezone: string };
  total_savings: number;
  monthly_income: number;
  monthly_expense: number;
  monthly_deposit: number;
  net_cashflow: number;
  target_counts: { total: number; active: number; completed: number; paused: number };
  priority_targets: TargetItem[];
  pro_analytics: {
    monthly_budgets: BudgetItem[];
    warning_or_critical_budgets: number;
    active_recurring_plans: RecurringPlanItem[];
    total_active_recurring_plans: number;
  } | null;
}

export type ActiveTab =
  | "dashboard"
  | "targets"
  | "transactions"
  | "categories"
  | "pro"
  | "profile"
  | "chatbot";
