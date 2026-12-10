const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const AdminRepository = require('../../repositories/admin/adminRepository');
const MemoryCacheService = require('../../services/admin/memoryCacheService');
const FileLogger = require('../../services/admin/fileLogger');
const AdminService = require('../../services/admin/adminService');
const AdminController = require('../../controllers/admin/adminController');

// Dependency Injection composition root pentru modulul Admin
const prisma = new PrismaClient();
const adminRepository = new AdminRepository(prisma);
const cacheService = new MemoryCacheService(300);
const fileLogger = new FileLogger();
const adminService = new AdminService(adminRepository, bcrypt, cacheService, fileLogger);
const adminController = new AdminController(adminService);

function requireAdminAuth(req, res, next) {
    if (req.session && req.session.admin) {
        return next();
    }
    return res.redirect('/admin/login');
}

// 0. Autentificare (Login / Logout)
router.get('/login', (req, res) => adminController.getLoginPage(req, res));
router.post('/login', (req, res) => adminController.postLogin(req, res));
router.get('/logout', (req, res) => adminController.getLogout(req, res));

// De aici în jos toate rutele necesită sesiune de admin
router.use(requireAdminAuth);

// Dashboard-ul
router.get('/dashboard', (req, res) => adminController.getDashboard(req, res));

// ==================== GESTIUNE CONTURI (ACCOUNTS) ====================
router.get('/accounts', (req, res) => adminController.listAccounts(req, res));
router.get('/accounts/:id/edit', (req, res) => adminController.getEditAccount(req, res));
router.get('/accounts/:id', (req, res) => adminController.getAccountDetails(req, res));
router.put('/accounts/:id', (req, res) => adminController.putAccount(req, res));
router.delete('/accounts/:id', (req, res) => adminController.deleteAccount(req, res));

// ==================== GESTIUNE STANDARDE (STANDARDS) ====================
router.get('/standards', (req, res) => adminController.listStandards(req, res));
router.get('/standards/create', (req, res) => adminController.getCreateStandardPage(req, res));
router.post('/Standards/Create', (req, res) => adminController.postCreateStandard(req, res));
router.get('/Standards/Edit/:id', (req, res) => adminController.getEditStandard(req, res));
router.post('/Standards/Edit/:id', (req, res) => adminController.postEditStandard(req, res));
router.get('/standards/:id', (req, res) => adminController.getStandardDetails(req, res));
router.put('/standards/:id', (req, res) => adminController.putStandard(req, res));
router.get('/Standards/Details/:id', (req, res) => adminController.getStandardDetails(req, res));
router.post('/Standards/Delete/:id', (req, res) => adminController.postDeleteStandard(req, res));

// ==================== REGULI, PACHETE ȘI JURNAL ====================
router.get('/rules', (req, res) => adminController.listRules(req, res));
router.get('/plans', (req, res) => adminController.listPlans(req, res));
router.get('/plans/:id/edit', (req, res) => adminController.getEditPlan(req, res));
router.post('/plans/:id/edit', (req, res) => adminController.postEditPlan(req, res));
router.get('/logs', (req, res) => adminController.listLogs(req, res));

router.get('/rules/create', (req, res) => adminController.getCreateRulePage(req, res));
router.post('/rules/create', (req, res) => adminController.postCreateRule(req, res));
router.get('/rules/:id/edit', (req, res) => adminController.getEditRule(req, res));
router.post('/rules/:id/edit', (req, res) => adminController.postEditRule(req, res));
router.delete('/rules/:id', (req, res) => adminController.deleteRule(req, res));
router.post('/rules/:id/delete', (req, res) => adminController.deleteRule(req, res));

module.exports = router;