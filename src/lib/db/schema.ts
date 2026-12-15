import { relations, sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  char,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ============================================================================
// PostgreSQL Enums
// ============================================================================

export const walletTypeEnum = pgEnum("wallet_type", [
  "bank",
  "ewallet",
  "cash",
  "credit",
]);

export const categoryTypeEnum = pgEnum("category_type", ["expense", "income"]);

export const transactionTypeEnum = pgEnum("transaction_type", [
  "expense",
  "income",
  "transfer",
  "receivable_settlement",
]);

export const splitModeEnum = pgEnum("split_mode", ["itemized", "even"]);

export const assigneeTypeEnum = pgEnum("assignee_type", ["owner", "contact"]);

export const receivableStatusEnum = pgEnum("receivable_status", [
  "unpaid",
  "partial",
  "paid",
]);

export const recurringTypeEnum = pgEnum("recurring_type", [
  "expense",
  "income",
]);

export const frequencyEnum = pgEnum("frequency", [
  "daily",
  "weekly",
  "monthly",
  "yearly",
]);

// ============================================================================
// Better Auth Tables (mapped via drizzleAdapter in Phase 2)
// ============================================================================

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  defaultWalletId: uuid("default_wallet_id").references(
    (): AnyPgColumn => wallets.id,
    { onDelete: "set null" },
  ),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export const passkeys = pgTable(
  "passkeys",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull().unique(),
    counter: integer("counter").notNull().default(0),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull().default(false),
    transports: text("transports"),
    aaguid: text("aaguid"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [index("passkeys_user_id_idx").on(table.userId)],
);

// ============================================================================
// Core Financial Tables (All IDR amounts stored as integer BIGINT)
// ============================================================================

export const wallets = pgTable(
  "wallets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: walletTypeEnum("type").notNull(),
    initialBalance: bigint("initial_balance", { mode: "number" })
      .notNull()
      .default(0),
    balance: bigint("balance", { mode: "number" }).notNull().default(0),
    colorPreset: text("color_preset").notNull().default("ocean-blue"),
    icon: text("icon").notNull().default("wallet"),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("wallets_user_archived_idx").on(table.userId, table.isArchived),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: categoryTypeEnum("type").notNull(),
    icon: text("icon").notNull(),
    color: text("color").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("categories_user_name_type_uq").on(
      table.userId,
      table.name,
      table.type,
    ),
  ],
);

export const recurringRules = pgTable(
  "recurring_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    type: recurringTypeEnum("type").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    merchant: text("merchant").notNull(),
    note: text("note"),
    frequency: frequencyEnum("frequency").notNull(),
    dayOfMonth: integer("day_of_month"),
    nextRunDate: date("next_run_date").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("recurring_active_next_run_idx").on(table.isActive, table.nextRunDate),
    index("recurring_user_id_idx").on(table.userId),
  ],
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "restrict" }),
    toWalletId: uuid("to_wallet_id").references(() => wallets.id, {
      onDelete: "restrict",
    }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    type: transactionTypeEnum("type").notNull(),
    cashAmount: bigint("cash_amount", { mode: "number" }).notNull(),
    transferFee: bigint("transfer_fee", { mode: "number" })
      .notNull()
      .default(0),
    personalAmount: bigint("personal_amount", { mode: "number" }).notNull(),
    merchant: text("merchant").notNull(),
    note: text("note"),
    rawInput: text("raw_input"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    recurringRuleId: uuid("recurring_rule_id").references(
      () => recurringRules.id,
      { onDelete: "set null" },
    ),
    recurringRunKey: text("recurring_run_key").unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("transactions_user_occurred_idx").on(
      table.userId,
      table.occurredAt.desc(),
    ),
    index("transactions_user_type_occurred_idx").on(
      table.userId,
      table.type,
      table.occurredAt,
    ),
    index("transactions_wallet_id_idx").on(table.walletId),
  ],
);

export const contacts = pgTable(
  "contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    shareToken: text("share_token").notNull().unique(),
    shareEnabled: boolean("share_enabled").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [unique("contacts_user_name_uq").on(table.userId, table.name)],
);

export const paymentProfiles = pgTable(
  "payment_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    bankName: text("bank_name").notNull(),
    accountNumber: text("account_number").notNull(),
    accountHolder: text("account_holder").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("payment_profiles_user_id_idx").on(table.userId)],
);

export const splitBills = pgTable(
  "split_bills",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    transactionId: uuid("transaction_id")
      .notNull()
      .unique()
      .references(() => transactions.id, { onDelete: "cascade" }),
    merchant: text("merchant").notNull(),
    splitMode: splitModeEnum("split_mode").notNull(),
    subtotal: bigint("subtotal", { mode: "number" }).notNull(),
    taxAmount: bigint("tax_amount", { mode: "number" }).notNull().default(0),
    serviceAmount: bigint("service_amount", { mode: "number" })
      .notNull()
      .default(0),
    discountAmount: bigint("discount_amount", { mode: "number" })
      .notNull()
      .default(0),
    totalAmount: bigint("total_amount", { mode: "number" }).notNull(),
    ownerShareAmount: bigint("owner_share_amount", { mode: "number" }).notNull(),
    billedAt: timestamp("billed_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("split_bills_user_id_idx").on(table.userId)],
);

export const splitBillItems = pgTable(
  "split_bill_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    splitBillId: uuid("split_bill_id")
      .notNull()
      .references(() => splitBills.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unitPrice: bigint("unit_price", { mode: "number" }).notNull(),
    subtotal: bigint("subtotal", { mode: "number" }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("split_bill_items_bill_id_idx").on(table.splitBillId)],
);

export const splitBillItemAssignments = pgTable(
  "split_bill_item_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => splitBillItems.id, { onDelete: "cascade" }),
    assigneeType: assigneeTypeEnum("assignee_type").notNull(),
    contactId: uuid("contact_id").references(() => contacts.id, {
      onDelete: "restrict",
    }),
  },
  (table) => [
    check(
      "split_item_assignee_consistency_chk",
      sql`(${table.assigneeType} = 'owner' AND ${table.contactId} IS NULL) OR (${table.assigneeType} = 'contact' AND ${table.contactId} IS NOT NULL)`,
    ),
    uniqueIndex("split_item_assign_owner_uidx")
      .on(table.itemId, table.assigneeType)
      .where(sql`${table.assigneeType} = 'owner'`),
    uniqueIndex("split_item_assign_contact_uidx")
      .on(table.itemId, table.contactId)
      .where(sql`${table.contactId} IS NOT NULL`),
    index("split_item_assign_contact_idx").on(table.contactId),
  ],
);

export const receivables = pgTable(
  "receivables",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    splitBillId: uuid("split_bill_id").references(() => splitBills.id, {
      onDelete: "cascade",
    }),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    amountOwed: bigint("amount_owed", { mode: "number" }).notNull(),
    amountPaid: bigint("amount_paid", { mode: "number" }).notNull().default(0),
    status: receivableStatusEnum("status").notNull().default("unpaid"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("receivables_user_contact_status_idx").on(
      table.userId,
      table.contactId,
      table.status,
    ),
  ],
);

export const receivablePayments = pgTable(
  "receivable_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    receivableId: uuid("receivable_id")
      .notNull()
      .references(() => receivables.id, { onDelete: "restrict" }),
    transactionId: uuid("transaction_id")
      .notNull()
      .unique()
      .references(() => transactions.id, { onDelete: "cascade" }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "restrict" }),
    amount: bigint("amount", { mode: "number" }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
    note: text("note"),
  },
  (table) => [index("receivable_payments_receivable_id_idx").on(table.receivableId)],
);

export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    month: char("month", { length: 7 }).notNull(),
    limitAmount: bigint("limit_amount", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("budgets_user_category_month_uq").on(
      table.userId,
      table.categoryId,
      table.month,
    ),
  ],
);

export const apiTokens = pgTable(
  "api_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("api_tokens_user_id_idx").on(table.userId)],
);

// ============================================================================
// Drizzle Relations
// ============================================================================

export const usersRelations = relations(users, ({ one, many }) => ({
  defaultWallet: one(wallets, {
    fields: [users.defaultWalletId],
    references: [wallets.id],
    relationName: "userDefaultWallet",
  }),
  sessions: many(sessions),
  accounts: many(accounts),
  passkeys: many(passkeys),
  wallets: many(wallets, { relationName: "userWallets" }),
  categories: many(categories),
  contacts: many(contacts),
  paymentProfiles: many(paymentProfiles),
  transactions: many(transactions),
  splitBills: many(splitBills),
  receivables: many(receivables),
  receivablePayments: many(receivablePayments),
  budgets: many(budgets),
  recurringRules: many(recurringRules),
  apiTokens: many(apiTokens),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const passkeysRelations = relations(passkeys, ({ one }) => ({
  user: one(users, {
    fields: [passkeys.userId],
    references: [users.id],
  }),
}));

export const walletsRelations = relations(wallets, ({ one, many }) => ({
  user: one(users, {
    fields: [wallets.userId],
    references: [users.id],
    relationName: "userWallets",
  }),
  transactions: many(transactions, { relationName: "sourceWallet" }),
  incomingTransfers: many(transactions, { relationName: "destinationWallet" }),
  recurringRules: many(recurringRules),
  receivablePayments: many(receivablePayments),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  user: one(users, {
    fields: [categories.userId],
    references: [users.id],
  }),
  transactions: many(transactions),
  budgets: many(budgets),
  recurringRules: many(recurringRules),
}));

export const recurringRulesRelations = relations(
  recurringRules,
  ({ one, many }) => ({
    user: one(users, {
      fields: [recurringRules.userId],
      references: [users.id],
    }),
    wallet: one(wallets, {
      fields: [recurringRules.walletId],
      references: [wallets.id],
    }),
    category: one(categories, {
      fields: [recurringRules.categoryId],
      references: [categories.id],
    }),
    transactions: many(transactions),
  }),
);

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  wallet: one(wallets, {
    fields: [transactions.walletId],
    references: [wallets.id],
    relationName: "sourceWallet",
  }),
  toWallet: one(wallets, {
    fields: [transactions.toWalletId],
    references: [wallets.id],
    relationName: "destinationWallet",
  }),
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  recurringRule: one(recurringRules, {
    fields: [transactions.recurringRuleId],
    references: [recurringRules.id],
  }),
  splitBill: one(splitBills, {
    fields: [transactions.id],
    references: [splitBills.transactionId],
  }),
  receivablePayment: one(receivablePayments, {
    fields: [transactions.id],
    references: [receivablePayments.transactionId],
  }),
}));

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  user: one(users, {
    fields: [contacts.userId],
    references: [users.id],
  }),
  itemAssignments: many(splitBillItemAssignments),
  receivables: many(receivables),
}));

export const paymentProfilesRelations = relations(
  paymentProfiles,
  ({ one }) => ({
    user: one(users, {
      fields: [paymentProfiles.userId],
      references: [users.id],
    }),
  }),
);

export const splitBillsRelations = relations(splitBills, ({ one, many }) => ({
  user: one(users, {
    fields: [splitBills.userId],
    references: [users.id],
  }),
  transaction: one(transactions, {
    fields: [splitBills.transactionId],
    references: [transactions.id],
  }),
  items: many(splitBillItems),
  receivables: many(receivables),
}));

export const splitBillItemsRelations = relations(
  splitBillItems,
  ({ one, many }) => ({
    splitBill: one(splitBills, {
      fields: [splitBillItems.splitBillId],
      references: [splitBills.id],
    }),
    assignments: many(splitBillItemAssignments),
  }),
);

export const splitBillItemAssignmentsRelations = relations(
  splitBillItemAssignments,
  ({ one }) => ({
    item: one(splitBillItems, {
      fields: [splitBillItemAssignments.itemId],
      references: [splitBillItems.id],
    }),
    contact: one(contacts, {
      fields: [splitBillItemAssignments.contactId],
      references: [contacts.id],
    }),
  }),
);

export const receivablesRelations = relations(receivables, ({ one, many }) => ({
  user: one(users, {
    fields: [receivables.userId],
    references: [users.id],
  }),
  splitBill: one(splitBills, {
    fields: [receivables.splitBillId],
    references: [splitBills.id],
  }),
  contact: one(contacts, {
    fields: [receivables.contactId],
    references: [contacts.id],
  }),
  payments: many(receivablePayments),
}));

export const receivablePaymentsRelations = relations(
  receivablePayments,
  ({ one }) => ({
    user: one(users, {
      fields: [receivablePayments.userId],
      references: [users.id],
    }),
    receivable: one(receivables, {
      fields: [receivablePayments.receivableId],
      references: [receivables.id],
    }),
    transaction: one(transactions, {
      fields: [receivablePayments.transactionId],
      references: [transactions.id],
    }),
    wallet: one(wallets, {
      fields: [receivablePayments.walletId],
      references: [wallets.id],
    }),
  }),
);

export const budgetsRelations = relations(budgets, ({ one }) => ({
  user: one(users, {
    fields: [budgets.userId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [budgets.categoryId],
    references: [categories.id],
  }),
}));

export const apiTokensRelations = relations(apiTokens, ({ one }) => ({
  user: one(users, {
    fields: [apiTokens.userId],
    references: [users.id],
  }),
}));
