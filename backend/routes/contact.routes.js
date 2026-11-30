
import { Router } from "express";

import {
    getContacts,
    getContact,
    createContact,
    updateContact,
    deleteContact,
} from "../controllers/contact.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Protect all contact routes
router.use(protect);

// Get all contacts and create a new contact
router.route("/")
    .get(getContacts)
    .post(createContact);

// Get, update, and delete a contact
router.route("/:id")
    .get(getContact)
    .put(updateContact)
    .delete(deleteContact);

export default router;
