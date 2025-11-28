const express = require("express");
const router = express.Router();
const controller = require("../controllers/dashboardController");

router.get("/summary", controller.getSummary);
router.get("/daily", controller.getDaily);
router.get("/overview", controller.getDashboard);

module.exports = router;
