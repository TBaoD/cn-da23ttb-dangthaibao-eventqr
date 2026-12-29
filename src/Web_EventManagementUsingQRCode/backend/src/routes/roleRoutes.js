const express = require("express");
const RoleController = require("../controllers/roleController");

const router = express.Router();

// GET /api/roles
router.get("/", RoleController.getAllRoles);

module.exports = router;