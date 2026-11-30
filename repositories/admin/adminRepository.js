class AdminRepository {
    constructor(prismaClient) {
        this.prisma = prismaClient;
    }

    async getDashboardCounts() {
        const [accountsCount, standardsCount, rulesCount] = await Promise.all([
            this.prisma.accounts.count({ where: { is_deleted: false } }),
            this.prisma.standards.count({ where: { is_deleted: false } }),
            this.prisma.compliance_rules.count({ where: { is_deleted: false } })
        ]);

        return { accountsCount, standardsCount, rulesCount };
    }

    // --- Accounts ---
    async findAccountByEmail(email) {
        return this.prisma.accounts.findFirst({ where: { email, is_deleted: false } });
    }

    async findFallbackAdmin() {
        return this.prisma.accounts.findFirst({
            where: { is_admin: true, is_deleted: false },
            select: { id: true }
        });
    }

    async findAllAccounts() {
        return this.prisma.accounts.findMany({
            where: { is_deleted: false },
            orderBy: { id: 'desc' }
        });
    }

    async findAccountById(id) {
        return this.prisma.accounts.findFirst({
            where: { id, is_deleted: false }
        });
    }

    async updateAccount(id, data) {
        return this.prisma.accounts.update({
            where: { id },
            data
        });
    }

    // Soft delete (ștergere logică)
    async softDeleteAccountById(id) {
        return this.prisma.accounts.update({
            where: { id },
            data: {
                is_deleted: true,
                is_active: false
            }
        });
    }

    // Hard delete (ștergere fizică)
    async deleteAccountById(id) {
        return this.prisma.accounts.delete({ where: { id } });
    }

    // --- Plans ---
    async findPlanByTier(tier) {
        return this.prisma.subscription_plans_config.findFirst({
            where: { tier, is_deleted: false }
        });
    }

    async findAllPlans() {
        return this.prisma.subscription_plans_config.findMany({
            where: { is_deleted: false },
            orderBy: { id: 'asc' }
        });
    }

    async findPlanById(id) {
        return this.prisma.subscription_plans_config.findFirst({
            where: { id, is_deleted: false }
        });
    }

    async updatePlan(id, data) {
        return this.prisma.subscription_plans_config.update({
            where: { id },
            data
        });
    }

    // Soft delete (ștergere logică)
    async softDeletePlanById(id) {
        return this.prisma.subscription_plans_config.update({
            where: { id },
            data: {
                is_deleted: true,
                is_active: false
            }
        });
    }

    // --- Standards ---
    async findAllStandards() {
        return this.prisma.standards.findMany({
            where: { is_deleted: false },
            orderBy: { id: 'desc' }
        });
    }

    async findStandardById(id) {
        return this.prisma.standards.findFirst({
            where: { id, is_deleted: false }
        });
    }

    async createStandard(data) {
        return this.prisma.standards.create({
            data: {
                ...data,
                is_deleted: false
            }
        });
    }

    async updateStandard(id, data) {
        return this.prisma.standards.update({
            where: { id },
            data
        });
    }

    // Soft delete (ștergere logică)
    async softDeleteStandardById(id) {
        return this.prisma.standards.update({
            where: { id },
            data: {
                is_deleted: true,
                is_active: false
            }
        });
    }

    // Hard delete (ștergere fizică)
    async deleteStandardById(id) {
        return this.prisma.standards.delete({ where: { id } });
    }

    // --- Compliance Rules ---
    async findAllRulesWithStandards() {
        return this.prisma.compliance_rules.findMany({
            where: { is_deleted: false },
            include: { standards: true },
            orderBy: { id: 'desc' }
        });
    }

    async findAllRulesWithoutStandards() {
        return this.prisma.compliance_rules.findMany({
            where: { is_deleted: false },
            orderBy: { id: 'desc' }
        });
    }

    async findRuleById(id) {
        return this.prisma.compliance_rules.findFirst({
            where: { id, is_deleted: false }
        });
    }

    async createRule(data) {
        return this.prisma.compliance_rules.create({
            data: {
                ...data,
                is_deleted: false
            }
        });
    }

    async updateRule(id, data) {
        return this.prisma.compliance_rules.update({
            where: { id },
            data
        });
    }

    // Soft delete (ștergere logică)
    async softDeleteRuleById(id) {
        return this.prisma.compliance_rules.update({
            where: { id },
            data: {
                is_deleted: true,
                is_active: false
            }
        });
    }

    // Hard delete (ștergere fizică)
    async deleteRuleById(id) {
        return this.prisma.compliance_rules.delete({ where: { id } });
    }

    // --- Admin Activity Logs ---
    async createActivityLog(data) {
        return this.prisma.admin_activity_logs.create({
            data: {
                ...data,
                is_deleted: false
            }
        });
    }

    async findAllActivityLogs() {
        return this.prisma.admin_activity_logs.findMany({
            where: { is_deleted: false },
            include: { accounts: true },
            orderBy: { created_at: 'desc' }
        });
    }
}

module.exports = AdminRepository;