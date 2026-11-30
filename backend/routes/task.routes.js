
import { Router } from "express";

import {
    getTasks,
    createTask,
    updateTask,
    deleteTask,
} from "../controllers/task.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// Protect all task routes
router.use(protect);

// Get all tasks and create a new task
router.route("/")
    .get(getTasks)
    .post(createTask);

// Update and delete a task
router.route("/:id")
    .put(updateTask)
    .delete(deleteTask);

export default router;
