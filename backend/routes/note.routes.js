
import { Router } from "express";

import {
    getNotes,
    createNote,
    updateNote,
    deleteNote,
} from "../controllers/note.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Protect all note routes
router.use(protect);

// Get all notes and create a new note
router.route("/")
    .get(getNotes)
    .post(createNote);

// Update and delete a note
router.route("/:id")
    .put(updateNote)
    .delete(deleteNote);

export default router;
