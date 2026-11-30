
import { Router } from "express";

import {
    getLeads,
    getLead,
    createLead,
    updateLead,
    deleteLead,
    reorderLeads,
} from "../controllers/lead.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Protect all lead routes
router.use(protect);

// Reorder leads in pipeline
router.patch("/reorder", reorderLeads);

// Get all leads and create a lead
router.route("/")
    .get(getLeads)
    .post(createLead);

// Get, update, and delete a single lead
router.route("/:id")
    .get(getLead)
    .put(updateLead)
    .delete(deleteLead);

export default router;
