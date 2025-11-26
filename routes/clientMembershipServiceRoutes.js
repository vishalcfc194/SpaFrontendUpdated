const express = require("express");
const router = express.Router();
const {
  getAll,
  getByClient,
  getByMembershipBill,
  create,
  update,
  delete: deleteService,
} = require("../controllers/clientMembershipServiceController");

router.get("/", getAll);
router.get("/bill/:membershipBillId", getByMembershipBill);
router.get("/:clientId", getByClient);
router.post("/", create);
router.put("/:id", update);
router.delete("/:id", deleteService);

module.exports = router;
