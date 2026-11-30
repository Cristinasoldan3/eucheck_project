const bcrypt = require('bcryptjs');

class AdminService {
    constructor(adminRepository, passwordHasher = bcrypt) {
        this.repo = adminRepository;
        this.hasher = passwordHasher;
    }

    async logActivity(sessionAdmin, { action_type, target_table, target_id = null, description }) {
        try {
            let adminId = sessionAdmin && sessionAdmin.id ? sessionAdmin.id : null;

            if (!adminId) {
                const fallbackAdmin = await this.repo.findFallbackAdmin();
                adminId = fallbackAdmin ? fallbackAdmin.id : null;
            }

            if (!adminId) return;

            await this.repo.createActivityLog({
                admin_account_id: adminId,
                action_type,
                target_table,
                target_id: target_id ? parseInt(target_id, 10) : null,
                description
            });
        } catch (err) {
            console.error('Eroare la salvarea în jurnalul de audit:', err);
        }
    }

    async authenticateAdmin(email, password) {
        const adminUser = await this.repo.findAccountByEmail(email);
        if (!adminUser || !adminUser.is_admin) {
            return { ok: false, error: 'Date invalide sau nu ai drepturi de administrator!' };
        }

        const isMatch = await this.hasher.compare(password, adminUser.password_hash);
        if (!isMatch) {
            return { ok: false, error: 'Parolă incorectă!' };
        }

        return { ok: true, admin: { id: adminUser.id, email: adminUser.email } };
    }

    async getDashboardCounts() {
        return this.repo.getDashboardCounts();
    }

    // --- Accounts ---
    async getAllAccounts() {
        return this.repo.findAllAccounts();
    }

    async getAccountById(id) {
        return this.repo.findAccountById(id);
    }

    async updateAccount(id, body, sessionAdmin) {
        const oldAccount = await this.repo.findAccountById(id);
        if (!oldAccount) {
            return { notFound: true };
        }

        const { email, full_name, company_name, vat_number, tier, tokens_balance } = body;
        const selectedTier = (tier || oldAccount.tier || 'STARTER').trim();
        const tierChanged = oldAccount.tier !== selectedTier;

        let planConfig = null;
        try {
            planConfig = await this.repo.findPlanByTier(selectedTier);
        } catch (_) {
            planConfig = null;
        }

        const hasExplicitTokens =
            body.tokens_balance !== undefined &&
            String(body.tokens_balance).trim() !== '';
        const parsedTokensInput = hasExplicitTokens ? parseInt(tokens_balance, 10) : NaN;

        let newTokens;
        if (tierChanged && planConfig && (!hasExplicitTokens || parsedTokensInput === oldAccount.tokens_balance)) {
            newTokens = planConfig.tokens_included;
        } else if (!Number.isNaN(parsedTokensInput)) {
            newTokens = parsedTokensInput;
        } else {
            newTokens = oldAccount.tokens_balance;
        }

        const newCanExportPdf =
            body.can_export_pdf !== undefined
                ? Boolean(body.can_export_pdf)
                : planConfig
                    ? Boolean(planConfig.can_export_pdf)
                    : Boolean(oldAccount.can_export_pdf);

        const newUnlimitedScans =
            body.has_unlimited_scans !== undefined
                ? Boolean(body.has_unlimited_scans)
                : selectedTier === 'ENTERPRISE'
                    ? true
                    : Boolean(oldAccount.has_unlimited_scans);

        const newActive =
            body.is_active !== undefined
                ? Boolean(body.is_active)
                : Boolean(oldAccount.is_active);

        await this.repo.updateAccount(id, {
            email,
            full_name: full_name || null,
            company_name: company_name || null,
            vat_number: vat_number || null,
            tier: selectedTier,
            tokens_balance: newTokens,
            can_export_pdf: newCanExportPdf,
            has_unlimited_scans: newUnlimitedScans,
            is_active: newActive
        });

        const changes = [];
        if (oldAccount.tokens_balance !== newTokens) {
            changes.push(`tokeni: ${oldAccount.tokens_balance} -> ${newTokens}`);
        }
        if (oldAccount.tier !== selectedTier) {
            changes.push(`pachet: ${oldAccount.tier} -> ${selectedTier}`);
        }
        if (oldAccount.is_active !== newActive) {
            changes.push(`activ: ${oldAccount.is_active} -> ${newActive}`);
        }
        if (oldAccount.can_export_pdf !== newCanExportPdf) {
            changes.push(`export PDF: ${oldAccount.can_export_pdf} -> ${newCanExportPdf}`);
        }
        if (oldAccount.has_unlimited_scans !== newUnlimitedScans) {
            changes.push(`scanări nelimitate: ${oldAccount.has_unlimited_scans} -> ${newUnlimitedScans}`);
        }

        await this.logActivity(sessionAdmin, {
            action_type: 'UPDATE_ACCOUNT',
            target_table: 'accounts',
            target_id: id,
            description: `Actualizare cont ${email}${changes.length ? ` (${changes.join(', ')})` : ''}`
        });

        return { notFound: false };
    }

    async softDeleteAccount(id, sessionAdmin) {
        const existingAccount = await this.repo.findAccountById(id);
        if (!existingAccount) {
            return { notFound: true };
        }

        await this.repo.softDeleteAccountById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'SOFT_DELETE_ACCOUNT',
            target_table: 'accounts',
            target_id: id,
            description: `A șters logic contul #${id}${existingAccount && existingAccount.email ? ` (${existingAccount.email})` : ''}`
        });

        return { notFound: false };
    }

    async deleteAccount(id, sessionAdmin) {
        const existingAccount = await this.repo.findAccountById(id);
        await this.repo.deleteAccountById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'DELETE_ACCOUNT',
            target_table: 'accounts',
            target_id: id,
            description: `A șters contul #${id}${existingAccount && existingAccount.email ? ` (${existingAccount.email})` : ''}`
        });
    }

    // --- Standards ---
    async getAllStandards() {
        return this.repo.findAllStandards();
    }

    async getStandardById(id) {
        return this.repo.findStandardById(id);
    }

    async createStandard(body, sessionAdmin) {
        const { code, title, category, description, official_url, version } = body;
        const parsedCategory = parseInt(category, 10);

        const createdStandard = await this.repo.createStandard({
            code: code.trim(),
            title,
            category: Number.isNaN(parsedCategory) ? 1 : parsedCategory,
            description: description || category || null,
            official_url: official_url || null,
            version: parseInt(version, 10) || 1,
            is_active: Boolean(body.is_active),
            is_deleted: false
        });

        await this.logActivity(sessionAdmin, {
            action_type: 'CREATE_STANDARD',
            target_table: 'standards',
            target_id: createdStandard.id,
            description: `A adăugat directiva ${createdStandard.code} - ${createdStandard.title}`
        });

        return createdStandard;
    }

    async updateStandardFull(id, body, sessionAdmin) {
        const { code, title, category, description, official_url, version } = body;
        const parsedCategory = parseInt(category, 10);

        await this.repo.updateStandard(id, {
            code,
            title,
            category: Number.isNaN(parsedCategory) ? 1 : parsedCategory,
            description: description || category || null,
            official_url: official_url || null,
            version: parseInt(version, 10) || 1,
            is_active: Boolean(body.is_active)
        });

        await this.logActivity(sessionAdmin, {
            action_type: 'UPDATE_STANDARD',
            target_table: 'standards',
            target_id: id,
            description: `A actualizat directiva #${id} (${code} - ${title})`
        });
    }

    async updateStandardSummary(id, body, sessionAdmin) {
        const { code, title, category, description } = body;

        await this.repo.updateStandard(id, {
            code,
            title,
            category: parseInt(category, 10),
            description
        });

        await this.logActivity(sessionAdmin, {
            action_type: 'UPDATE_STANDARD',
            target_table: 'standards',
            target_id: id,
            description: `A actualizat directiva #${id} (${code} - ${title})`
        });
    }

    async softDeleteStandard(id, sessionAdmin) {
        const existingStandard = await this.repo.findStandardById(id);
        if (!existingStandard) {
            return { notFound: true };
        }

        await this.repo.softDeleteStandardById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'SOFT_DELETE_STANDARD',
            target_table: 'standards',
            target_id: id,
            description: `A șters logic directiva #${id}${existingStandard && existingStandard.code ? ` (${existingStandard.code} - ${existingStandard.title})` : ''}`
        });

        return { notFound: false };
    }

    async deleteStandard(id, sessionAdmin) {
        await this.repo.deleteStandardById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'DELETE_STANDARD',
            target_table: 'standards',
            target_id: id,
            description: `A șters directiva #${id}`
        });
    }

    // --- Rules ---
    async getRulesWithStandards() {
        let rules = [];
        try {
            rules = await this.repo.findAllRulesWithStandards();
        } catch (_) {
            rules = await this.repo.findAllRulesWithoutStandards();
        }

        let standards = [];
        try {
            standards = await this.repo.findAllStandards();
        } catch (_) {
            standards = [];
        }

        return { rules, standards };
    }

    async getStandardsSafe() {
        try {
            return await this.repo.findAllStandards();
        } catch (_) {
            return [];
        }
    }

    async getRuleById(id) {
        return this.repo.findRuleById(id);
    }

    parseRuleBody(body) {
        const {
            clause_reference,
            clause,
            article_code,
            title,
            name,
            standard_id,
            weight,
            score_weight,
            recommendation,
            keywords
        } = body;

        const parsedStandardId = parseInt(standard_id, 10);
        if (Number.isNaN(parsedStandardId)) {
            return { error: 'Selectează un standard valid.' };
        }

        const parsedWeight = parseInt(weight ?? score_weight, 10);
        const resolvedClauseRef = (clause_reference || clause || article_code || '').trim();
        const resolvedTitle = (title || name || '').trim();

        const parsedKeywords = Array.isArray(keywords)
            ? keywords.map((k) => String(k).trim()).filter(Boolean)
            : typeof keywords === 'string' && keywords.trim()
                ? keywords.split(',').map((k) => k.trim()).filter(Boolean)
                : [];

        return {
            data: {
                standard_id: parsedStandardId,
                clause_reference: resolvedClauseRef,
                title: resolvedTitle,
                keywords: parsedKeywords,
                weight: Number.isNaN(parsedWeight) ? 1 : parsedWeight,
                is_mandatory: Boolean(body.is_mandatory),
                recommendation: recommendation && recommendation.trim() ? recommendation.trim() : null
            },
            resolvedTitle,
            resolvedClauseRef
        };
    }

    async createRule(body, sessionAdmin) {
        const parsed = this.parseRuleBody(body);
        if (parsed.error) {
            return { invalidInput: true, message: parsed.error };
        }

        const createdRule = await this.repo.createRule({
            ...parsed.data,
            is_active: true,
            is_deleted: false
        });

        await this.logActivity(sessionAdmin, {
            action_type: 'CREATE_RULE',
            target_table: 'compliance_rules',
            target_id: createdRule.id,
            description: `A adăugat regula "${parsed.resolvedTitle}" (${parsed.resolvedClauseRef})`
        });

        return { invalidInput: false, rule: createdRule };
    }

    async updateRule(id, body, sessionAdmin) {
        const parsed = this.parseRuleBody(body);
        if (parsed.error) {
            return { invalidInput: true, message: parsed.error };
        }

        await this.repo.updateRule(id, parsed.data);

        await this.logActivity(sessionAdmin, {
            action_type: 'UPDATE_RULE',
            target_table: 'compliance_rules',
            target_id: id,
            description: `A modificat regula #${id} "${parsed.resolvedTitle}" (${parsed.resolvedClauseRef})`
        });

        return { invalidInput: false };
    }

    async softDeleteRule(id, sessionAdmin) {
        const existingRule = await this.repo.findRuleById(id);
        if (!existingRule) {
            return { notFound: true };
        }

        await this.repo.softDeleteRuleById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'SOFT_DELETE_RULE',
            target_table: 'compliance_rules',
            target_id: id,
            description: `A șters logic regula #${id} "${existingRule.title}" (${existingRule.clause_reference})`
        });

        return { notFound: false };
    }

    async deleteRule(id, sessionAdmin) {
        await this.repo.deleteRuleById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'DELETE_RULE',
            target_table: 'compliance_rules',
            target_id: id,
            description: `A șters regula de conformitate #${id}`
        });
    }

    // --- Plans ---
    async getSortedPlans() {
        const orderMap = { STARTER: 1, BUSINESS_PRO: 2, PRO: 3, ENTERPRISE: 4 };
        let rawPlans = [];
        try {
            rawPlans = await this.repo.findAllPlans();
        } catch (_) {
            rawPlans = [];
        }

        return rawPlans
            .map((p) => ({
                ...p,
                price_eur: Number(p.price_eur || 0)
            }))
            .sort((a, b) => (orderMap[a.tier] || 99) - (orderMap[b.tier] || 99));
    }

    async getPlanById(id) {
        const plan = await this.repo.findPlanById(id);
        if (!plan) return null;
        return { ...plan, price_eur: Number(plan.price_eur || 0) };
    }

    async updatePlan(id, body, sessionAdmin) {
        const oldPlan = await this.repo.findPlanById(id);
        if (!oldPlan) {
            return { notFound: true };
        }

        const displayName = (body.display_name || oldPlan.display_name).trim();
        const priceEur = parseFloat(body.price_eur);
        const tokensIncluded = parseInt(body.tokens_included, 10);
        const canExportPdf = Boolean(body.can_export_pdf);
        const isActive = Boolean(body.is_active);

        const safePrice = Number.isNaN(priceEur) ? Number(oldPlan.price_eur || 0) : priceEur;
        const safeTokens = Number.isNaN(tokensIncluded) ? oldPlan.tokens_included : tokensIncluded;

        await this.repo.updatePlan(id, {
            display_name: displayName,
            price_eur: safePrice,
            tokens_included: safeTokens,
            can_export_pdf: canExportPdf,
            is_active: isActive
        });

        const changes = [];
        if (Number(oldPlan.price_eur) !== safePrice) {
            changes.push(`preț: ${Number(oldPlan.price_eur)} -> ${safePrice} EUR`);
        }
        if (oldPlan.tokens_included !== safeTokens) {
            changes.push(`tokeni: ${oldPlan.tokens_included} -> ${safeTokens}`);
        }
        if (oldPlan.can_export_pdf !== canExportPdf) {
            changes.push(`PDF: ${oldPlan.can_export_pdf} -> ${canExportPdf}`);
        }
        if (oldPlan.is_active !== isActive) {
            changes.push(`activ: ${oldPlan.is_active} -> ${isActive}`);
        }

        await this.logActivity(sessionAdmin, {
            action_type: 'UPDATE_PLAN',
            target_table: 'subscription_plans_config',
            target_id: id,
            description: `Actualizare pachet ${oldPlan.tier} (${displayName})${changes.length ? ` [${changes.join(', ')}]` : ''}`
        });

        return { notFound: false };
    }

    async softDeletePlan(id, sessionAdmin) {
        const existingPlan = await this.repo.findPlanById(id);
        if (!existingPlan) {
            return { notFound: true };
        }

        await this.repo.softDeletePlanById(id);

        await this.logActivity(sessionAdmin, {
            action_type: 'SOFT_DELETE_PLAN',
            target_table: 'subscription_plans_config',
            target_id: id,
            description: `A șters logic pachetul #${id} (${existingPlan.tier} - ${existingPlan.display_name})`
        });

        return { notFound: false };
    }

    // --- Logs ---
    formatLocalDateISO(dt) {
        if (!dt) return '';
        const d = new Date(dt);
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Bucharest',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(d);
        const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
        return `${map.year}-${map.month}-${map.day}`;
    }

    async getMappedLogs(sessionAdmin) {
        let rawLogs = [];
        try {
            rawLogs = await this.repo.findAllActivityLogs();
        } catch (_) {
            rawLogs = [];
        }

        return rawLogs.map((item) => ({
            id: item.id,
            action: item.action_type || 'ACȚIUNE',
            user: (item.accounts && item.accounts.email) || (sessionAdmin && sessionAdmin.email) || 'admin.eucheck@gmail.com',
            details: item.description || `${item.target_table || 'Sistem'}${item.target_id ? ` #${item.target_id}` : ''}`,
            timestamp: item.created_at ? new Date(item.created_at).toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest' }) : '-',
            dateISO: this.formatLocalDateISO(item.created_at)
        }));
    }
}

module.exports = AdminService;