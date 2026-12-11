const bcrypt = require('bcryptjs');
const MemoryCacheService = require('./memoryCacheService');
const FileLogger = require('./fileLogger');

const CACHE_KEYS = {
    STANDARDS_ALL: 'admin:standards:all',
    STANDARDS_PREFIX: 'admin:standards:',
    RULES_ALL: 'admin:rules:all',
    RULES_PREFIX: 'admin:rules:',
    PLANS_ALL: 'admin:plans:all',
    PLANS_PREFIX: 'admin:plans:'
};

class AdminService {
    constructor(
        adminRepository,
        passwordHasher = bcrypt,
        cacheService = new MemoryCacheService(300),
        logger = new FileLogger()
    ) {
        this.repo = adminRepository;
        this.hasher = passwordHasher;
        this.cache = cacheService;
        this.logger = logger;
    }

    invalidateStandardsCache(id = null) {
        this.cache.remove(CACHE_KEYS.STANDARDS_ALL);
        if (id) {
            this.cache.remove(`${CACHE_KEYS.STANDARDS_PREFIX}${id}`);
        } else {
            this.cache.removeByPattern(CACHE_KEYS.STANDARDS_PREFIX);
        }
        this.cache.remove(CACHE_KEYS.RULES_ALL);
        this.cache.removeByPattern(CACHE_KEYS.RULES_PREFIX);
    }

    invalidateRulesCache(id = null) {
        this.cache.remove(CACHE_KEYS.RULES_ALL);
        if (id) {
            this.cache.remove(`${CACHE_KEYS.RULES_PREFIX}${id}`);
        } else {
            this.cache.removeByPattern(CACHE_KEYS.RULES_PREFIX);
        }
    }

    invalidatePlansCache(id = null) {
        this.cache.remove(CACHE_KEYS.PLANS_ALL);
        if (id) {
            this.cache.remove(`${CACHE_KEYS.PLANS_PREFIX}${id}`);
        } else {
            this.cache.removeByPattern(CACHE_KEYS.PLANS_PREFIX);
        }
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

            this.logger.info(`${action_type} pe ${target_table}`, {
                adminId,
                targetId: target_id || null,
                description
            });
        } catch (err) {
            this.logger.error('Eroare la salvarea în jurnalul de audit', err);
            console.error('Eroare la salvarea în jurnalul de audit:', err);
        }
    }

    async authenticateAdmin(email, password) {
        try {
            const adminUser = await this.repo.findAccountByEmail(email);
            if (!adminUser || !adminUser.is_admin) {
                this.logger.warn('Tentativă autentificare admin eșuată', { email });
                return { ok: false, error: 'Date invalide sau nu ai drepturi de administrator!' };
            }

            const isMatch = await this.hasher.compare(password, adminUser.password_hash);
            if (!isMatch) {
                this.logger.warn('Parolă greșită la autentificare admin', { email });
                return { ok: false, error: 'Parolă incorectă!' };
            }

            this.logger.info('Autentificare admin reușită', { adminId: adminUser.id, email: adminUser.email });
            return { ok: true, admin: { id: adminUser.id, email: adminUser.email } };
        } catch (err) {
            this.logger.error('Eroare la autentificarea admin', err);
            throw err;
        }
    }

    async getDashboardCounts() {
        try {
            return await this.repo.getDashboardCounts();
        } catch (err) {
            this.logger.error('Eroare la citirea contorilor dashboard admin', err);
            throw err;
        }
    }

    // --- Accounts ---
    async getAllAccounts() {
        try {
            return await this.repo.findAllAccounts();
        } catch (err) {
            this.logger.error('Eroare la citirea conturilor', err);
            throw err;
        }
    }

    async getAccountById(id) {
        try {
            return await this.repo.findAccountById(id);
        } catch (err) {
            this.logger.error(`Eroare la citirea contului #${id}`, err);
            throw err;
        }
    }

    async updateAccount(id, body, sessionAdmin) {
        try {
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
            } catch (err) {
                this.logger.warn('Nu s-a putut încărca configurarea pachetului la updateAccount', { selectedTier, error: err.message });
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
        } catch (err) {
            this.logger.error(`Eroare la actualizarea contului #${id}`, err);
            throw err;
        }
    }

    async softDeleteAccount(id, sessionAdmin) {
        try {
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
        } catch (err) {
            this.logger.error(`Eroare la ștergerea logică a contului #${id}`, err);
            throw err;
        }
    }

    async deleteAccount(id, sessionAdmin) {
        try {
            const existingAccount = await this.repo.findAccountById(id);
            await this.repo.deleteAccountById(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'DELETE_ACCOUNT',
                target_table: 'accounts',
                target_id: id,
                description: `A șters contul #${id}${existingAccount && existingAccount.email ? ` (${existingAccount.email})` : ''}`
            });
        } catch (err) {
            this.logger.error(`Eroare la ștergerea fizică a contului #${id}`, err);
            throw err;
        }
    }

    // --- Standards ---
    async getAllStandards() {
        try {
            if (this.cache.isSet(CACHE_KEYS.STANDARDS_ALL)) {
                return this.cache.get(CACHE_KEYS.STANDARDS_ALL);
            }
            const standards = await this.repo.findAllStandards();
            this.cache.set(CACHE_KEYS.STANDARDS_ALL, standards);
            return standards;
        } catch (err) {
            this.logger.error('Eroare la citirea standardelor', err);
            throw err;
        }
    }

    async getStandardById(id) {
        const key = `${CACHE_KEYS.STANDARDS_PREFIX}${id}`;
        try {
            if (this.cache.isSet(key)) {
                return this.cache.get(key);
            }
            const standard = await this.repo.findStandardById(id);
            if (standard) {
                this.cache.set(key, standard);
            }
            return standard;
        } catch (err) {
            this.logger.error(`Eroare la citirea standardului #${id}`, err);
            throw err;
        }
    }

    async createStandard(body, sessionAdmin) {
        try {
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

            this.invalidateStandardsCache();

            await this.logActivity(sessionAdmin, {
                action_type: 'CREATE_STANDARD',
                target_table: 'standards',
                target_id: createdStandard.id,
                description: `A adăugat directiva ${createdStandard.code} - ${createdStandard.title}`
            });

            return createdStandard;
        } catch (err) {
            this.logger.error('Eroare la crearea directivei', err);
            throw err;
        }
    }

    async updateStandardFull(id, body, sessionAdmin) {
        try {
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

            this.invalidateStandardsCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'UPDATE_STANDARD',
                target_table: 'standards',
                target_id: id,
                description: `A actualizat directiva #${id} (${code} - ${title})`
            });
        } catch (err) {
            this.logger.error(`Eroare la actualizarea completă a directivei #${id}`, err);
            throw err;
        }
    }

    async updateStandardSummary(id, body, sessionAdmin) {
        try {
            const { code, title, category, description } = body;

            await this.repo.updateStandard(id, {
                code,
                title,
                category: parseInt(category, 10),
                description
            });

            this.invalidateStandardsCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'UPDATE_STANDARD',
                target_table: 'standards',
                target_id: id,
                description: `A actualizat directiva #${id} (${code} - ${title})`
            });
        } catch (err) {
            this.logger.error(`Eroare la actualizarea sumarului directivei #${id}`, err);
            throw err;
        }
    }

    async softDeleteStandard(id, sessionAdmin) {
        try {
            const existingStandard = await this.repo.findStandardById(id);
            if (!existingStandard) {
                return { notFound: true };
            }

            await this.repo.softDeleteStandardById(id);
            this.invalidateStandardsCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'SOFT_DELETE_STANDARD',
                target_table: 'standards',
                target_id: id,
                description: `A șters logic directiva #${id}${existingStandard && existingStandard.code ? ` (${existingStandard.code} - ${existingStandard.title})` : ''}`
            });

            return { notFound: false };
        } catch (err) {
            this.logger.error(`Eroare la ștergerea logică a directivei #${id}`, err);
            throw err;
        }
    }

    async deleteStandard(id, sessionAdmin) {
        try {
            await this.repo.deleteStandardById(id);
            this.invalidateStandardsCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'DELETE_STANDARD',
                target_table: 'standards',
                target_id: id,
                description: `A șters directiva #${id}`
            });
        } catch (err) {
            this.logger.error(`Eroare la ștergerea fizică a directivei #${id}`, err);
            throw err;
        }
    }

    // --- Rules ---
    async getRulesWithStandards() {
        try {
            if (this.cache.isSet(CACHE_KEYS.RULES_ALL)) {
                return this.cache.get(CACHE_KEYS.RULES_ALL);
            }

            let rules = [];
            try {
                rules = await this.repo.findAllRulesWithStandards();
            } catch (_) {
                rules = await this.repo.findAllRulesWithoutStandards();
            }

            const standards = await this.getStandardsSafe();
            const payload = { rules, standards };
            this.cache.set(CACHE_KEYS.RULES_ALL, payload);
            return payload;
        } catch (err) {
            this.logger.error('Eroare la încărcarea regulilor cu standarde', err);
            throw err;
        }
    }

    async getStandardsSafe() {
        try {
            return await this.getAllStandards();
        } catch (_) {
            return [];
        }
    }

    async getRuleById(id) {
        const key = `${CACHE_KEYS.RULES_PREFIX}${id}`;
        try {
            if (this.cache.isSet(key)) {
                return this.cache.get(key);
            }
            const rule = await this.repo.findRuleById(id);
            if (rule) {
                this.cache.set(key, rule);
            }
            return rule;
        } catch (err) {
            this.logger.error(`Eroare la citirea regulii #${id}`, err);
            throw err;
        }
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
        try {
            const parsed = this.parseRuleBody(body);
            if (parsed.error) {
                return { invalidInput: true, message: parsed.error };
            }

            const createdRule = await this.repo.createRule({
                ...parsed.data,
                is_active: true,
                is_deleted: false
            });

            this.invalidateRulesCache();

            await this.logActivity(sessionAdmin, {
                action_type: 'CREATE_RULE',
                target_table: 'compliance_rules',
                target_id: createdRule.id,
                description: `A adăugat regula "${parsed.resolvedTitle}" (${parsed.resolvedClauseRef})`
            });

            return { invalidInput: false, rule: createdRule };
        } catch (err) {
            this.logger.error('Eroare la crearea regulii de conformitate', err);
            throw err;
        }
    }

    async updateRule(id, body, sessionAdmin) {
        try {
            const parsed = this.parseRuleBody(body);
            if (parsed.error) {
                return { invalidInput: true, message: parsed.error };
            }

            await this.repo.updateRule(id, parsed.data);
            this.invalidateRulesCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'UPDATE_RULE',
                target_table: 'compliance_rules',
                target_id: id,
                description: `A modificat regula #${id} "${parsed.resolvedTitle}" (${parsed.resolvedClauseRef})`
            });

            return { invalidInput: false };
        } catch (err) {
            this.logger.error(`Eroare la modificarea regulii #${id}`, err);
            throw err;
        }
    }

    async softDeleteRule(id, sessionAdmin) {
        try {
            const existingRule = await this.repo.findRuleById(id);
            if (!existingRule) {
                return { notFound: true };
            }

            await this.repo.softDeleteRuleById(id);
            this.invalidateRulesCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'SOFT_DELETE_RULE',
                target_table: 'compliance_rules',
                target_id: id,
                description: `A șters logic regula #${id} "${existingRule.title}" (${existingRule.clause_reference})`
            });

            return { notFound: false };
        } catch (err) {
            this.logger.error(`Eroare la ștergerea logică a regulii #${id}`, err);
            throw err;
        }
    }

    async deleteRule(id, sessionAdmin) {
        try {
            await this.repo.deleteRuleById(id);
            this.invalidateRulesCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'DELETE_RULE',
                target_table: 'compliance_rules',
                target_id: id,
                description: `A șters regula de conformitate #${id}`
            });
        } catch (err) {
            this.logger.error(`Eroare la ștergerea fizică a regulii #${id}`, err);
            throw err;
        }
    }

    // --- Plans ---
    async getSortedPlans() {
        try {
            if (this.cache.isSet(CACHE_KEYS.PLANS_ALL)) {
                return this.cache.get(CACHE_KEYS.PLANS_ALL);
            }

            const orderMap = { STARTER: 1, BUSINESS_PRO: 2, PRO: 3, ENTERPRISE: 4 };
            let rawPlans = [];
            try {
                rawPlans = await this.repo.findAllPlans();
            } catch (_) {
                rawPlans = [];
            }

            const sorted = rawPlans
                .map((p) => ({
                    ...p,
                    price_eur: Number(p.price_eur || 0)
                }))
                .sort((a, b) => (orderMap[a.tier] || 99) - (orderMap[b.tier] || 99));

            this.cache.set(CACHE_KEYS.PLANS_ALL, sorted);
            return sorted;
        } catch (err) {
            this.logger.error('Eroare la citirea pachetelor', err);
            throw err;
        }
    }

    async getPlanById(id) {
        const key = `${CACHE_KEYS.PLANS_PREFIX}${id}`;
        try {
            if (this.cache.isSet(key)) {
                return this.cache.get(key);
            }
            const plan = await this.repo.findPlanById(id);
            if (!plan) return null;
            const mapped = { ...plan, price_eur: Number(plan.price_eur || 0) };
            this.cache.set(key, mapped);
            return mapped;
        } catch (err) {
            this.logger.error(`Eroare la citirea pachetului #${id}`, err);
            throw err;
        }
    }

    async updatePlan(id, body, sessionAdmin) {
        try {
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

            this.invalidatePlansCache(id);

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
        } catch (err) {
            this.logger.error(`Eroare la actualizarea pachetului #${id}`, err);
            throw err;
        }
    }

    async softDeletePlan(id, sessionAdmin) {
        try {
            const existingPlan = await this.repo.findPlanById(id);
            if (!existingPlan) {
                return { notFound: true };
            }

            await this.repo.softDeletePlanById(id);
            this.invalidatePlansCache(id);

            await this.logActivity(sessionAdmin, {
                action_type: 'SOFT_DELETE_PLAN',
                target_table: 'subscription_plans_config',
                target_id: id,
                description: `A șters logic pachetul #${id} (${existingPlan.tier} - ${existingPlan.display_name})`
            });

            return { notFound: false };
        } catch (err) {
            this.logger.error(`Eroare la ștergerea logică a pachetului #${id}`, err);
            throw err;
        }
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
        } catch (err) {
            this.logger.warn('Nu s-au putut încărca logurile de activitate din DB', { error: err.message });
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