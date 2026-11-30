class AdminController {
    constructor(adminService) {
        this.service = adminService;
    }

    parseId(rawId) {
        const id = parseInt(rawId, 10);
        return Number.isNaN(id) ? null : id;
    }

    // --- Auth ---
    getLoginPage(req, res) {
        res.render('admin/login', { error: null });
    }

    async postLogin(req, res) {
        const { email, password } = req.body;
        try {
            const result = await this.service.authenticateAdmin(email, password);
            if (!result.ok) {
                return res.render('admin/login', { error: result.error });
            }

            req.session.admin = result.admin;
            res.redirect('/admin/dashboard');
        } catch (err) {
            console.error(err);
            res.render('admin/login', { error: 'Eroare de server la autentificare.' });
        }
    }

    getLogout(req, res) {
        req.session.destroy(() => {
            res.redirect('/admin/login');
        });
    }

    // --- Dashboard ---
    async getDashboard(req, res) {
        try {
            const { accountsCount, standardsCount, rulesCount } = await this.service.getDashboardCounts();
            res.render('admin/dashboard', {
                admin: req.session.admin,
                accountsCount,
                standardsCount,
                rulesCount
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea datelor din baza de date.');
        }
    }

    // --- Accounts ---
    async listAccounts(req, res) {
        try {
            const accounts = await this.service.getAllAccounts();
            res.render('accounts/index', { accounts });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la server');
        }
    }

    async getEditAccount(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const account = await this.service.getAccountById(id);
            if (!account) return res.status(404).send('Cont negăsit');

            res.render('accounts/edit', { account });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la server');
        }
    }

    async getAccountDetails(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const account = await this.service.getAccountById(id);
            if (!account) return res.status(404).send('Cont negăsit');

            res.render('accounts/details', { account });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la server');
        }
    }

    async putAccount(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.updateAccount(id, req.body, req.session ? req.session.admin : null);
            if (result.notFound) return res.status(404).send('Cont negăsit');

            res.redirect('/admin/accounts');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la actualizarea contului');
        }
    }

    async deleteAccount(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.softDeleteAccount(id, req.session ? req.session.admin : null);
            if (result && result.notFound) return res.status(404).send('Cont negăsit');

            res.redirect('/admin/accounts');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la ștergerea contului');
        }
    }

    // --- Standards ---
    async listStandards(req, res) {
        try {
            const standards = await this.service.getAllStandards();
            res.render('standards/index', { standards });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la server');
        }
    }

    getCreateStandardPage(req, res) {
        res.render('standards/create');
    }

    async postCreateStandard(req, res) {
        try {
            await this.service.createStandard(req.body, req.session ? req.session.admin : null);
            res.redirect('/admin/standards');
        } catch (error) {
            if (error.code === 'P2002') {
                return res.status(400).send('Există deja o directivă cu acest cod. Folosește un cod unic.');
            }
            console.error(error);
            res.status(400).send('Eroare la adăugarea directivei.');
        }
    }

    async getEditStandard(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const standard = await this.service.getStandardById(id);
            if (!standard) return res.status(404).send('Directivă negăsită');

            res.render('standards/edit', { standard });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea formularului de editare.');
        }
    }

    async postEditStandard(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            await this.service.updateStandardFull(id, req.body, req.session ? req.session.admin : null);
            res.redirect('/admin/standards');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la actualizarea directivei.');
        }
    }

    async getStandardDetails(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const standard = await this.service.getStandardById(id);
            if (!standard) return res.status(404).send('Directivă negăsită');

            res.render('standards/details', { standard });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea detaliilor.');
        }
    }

    async putStandard(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            await this.service.updateStandardSummary(id, req.body, req.session ? req.session.admin : null);
            res.redirect('/admin/standards');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la actualizare');
        }
    }

    async postDeleteStandard(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.softDeleteStandard(id, req.session ? req.session.admin : null);
            if (result && result.notFound) return res.status(404).send('Directivă negăsită');

            res.redirect('/admin/standards');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la ștergerea directivei.');
        }
    }

    // --- Rules ---
    async listRules(req, res) {
        try {
            const { rules, standards } = await this.service.getRulesWithStandards();
            res.render('compliance/index', {
                rules,
                complianceRules: rules,
                standards,
                admin: req.session.admin
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea regulilor de conformitate.');
        }
    }

    async getCreateRulePage(req, res) {
        try {
            const standards = await this.service.getStandardsSafe();
            res.render('compliance/create', { standards, admin: req.session.admin });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea formularului de regulă.');
        }
    }

    async postCreateRule(req, res) {
        try {
            const result = await this.service.createRule(req.body, req.session ? req.session.admin : null);
            if (result.invalidInput) {
                return res.status(400).send(result.message);
            }
            res.redirect('/admin/rules');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la salvarea regulii de conformitate: ' + error.message);
        }
    }

    async getEditRule(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const rule = await this.service.getRuleById(id);
            if (!rule) return res.status(404).send('Regulă negăsită');

            const standards = await this.service.getStandardsSafe();
            res.render('compliance/edit', { rule, standards, admin: req.session.admin });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea formularului de editare.');
        }
    }

    async postEditRule(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.updateRule(id, req.body, req.session ? req.session.admin : null);
            if (result.invalidInput) {
                return res.status(400).send(result.message);
            }
            res.redirect('/admin/rules');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la actualizarea regulii: ' + error.message);
        }
    }

    async deleteRule(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.softDeleteRule(id, req.session ? req.session.admin : null);
            if (result && result.notFound) return res.status(404).send('Regulă negăsită');

            res.redirect('/admin/rules');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la ștergerea regulii.');
        }
    }

    // --- Plans ---
    async listPlans(req, res) {
        try {
            const plans = await this.service.getSortedPlans();
            res.render('admin/plans/index', {
                plans,
                admin: req.session.admin
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea pachetelor.');
        }
    }

    async getEditPlan(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const plan = await this.service.getPlanById(id);
            if (!plan) return res.status(404).send('Pachet negăsit');

            res.render('admin/plans/edit', {
                plan,
                admin: req.session.admin
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea formularului de editare pachet.');
        }
    }

    async postEditPlan(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.updatePlan(id, req.body, req.session ? req.session.admin : null);
            if (result.notFound) return res.status(404).send('Pachet negăsit');

            res.redirect('/admin/plans');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la actualizarea pachetului.');
        }
    }

    async deletePlan(req, res) {
        try {
            const id = this.parseId(req.params.id);
            if (!id) return res.status(400).send('ID invalid');

            const result = await this.service.softDeletePlan(id, req.session ? req.session.admin : null);
            if (result && result.notFound) return res.status(404).send('Pachet negăsit');

            res.redirect('/admin/plans');
        } catch (error) {
            console.error(error);
            res.status(400).send('Eroare la ștergerea pachetului.');
        }
    }

    // --- Logs ---
    async listLogs(req, res) {
        try {
            const sessionAdmin = req.session ? req.session.admin : null;
            const mappedLogs = await this.service.getMappedLogs(sessionAdmin);
            res.render('admin/logs/index', {
                adminLogs: mappedLogs,
                logs: mappedLogs,
                admin: sessionAdmin
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Eroare la încărcarea jurnalului.');
        }
    }
}

module.exports = AdminController;