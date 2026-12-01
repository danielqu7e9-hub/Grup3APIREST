import type { Request, Response } from "express";
import * as realtime from "../realtime/events";
import * as shareServices from "../services/share.services";
import * as taskServices from "../services/task.services";
import * as tasklistsServices from "../services/tasklists.services";
import { parseId, parseTaskUpdateBody, parseTaskCreateBody } from "../utils/parse";

// GET /task
export async function getAll(req: Request, res: Response) {
    try {
        // Look if ID is Integer
        const listId = parseId(req.query.listId);
        if ( listId === null ) {
            return res.status(400).json({ error: "Wrong ID type" });
        }

        const tasks = await taskServices.getAll(listId, res.locals.userId);

        res.status(200).json(tasks);

    } catch (err) {
        console.log(`${err}`);
        res.status(500).json({ error: "Database error" })
    }
}

// GET /task by id
export async function getById(req: Request, res: Response) {
    try {
        // Look if ID is Integer
        const id = parseId(req.params.id);
        if ( id === null ) {
            return res.status(400).json({ error: "Wrong ID type" });
        }

        // Look if it exists
        const task = await taskServices.getById(id, res.locals.userId);
        if (!task) {
            return res.status(404).json({ error: "Task with this ID doesn't exist" });
        }

        // Return
        res.status(200).json(task);

    } catch (err) {
        console.log(`${err}`);
        res.status(500).json({ error: "Database error" })
    }
}

// POST /task
export async function create(req: Request, res: Response) {
    try {
        // Look if body is valid
        const data = parseTaskCreateBody(req.body);
        if ( data === null ) {
            return res.status(400).json({ error: "Wrong body type" });
        }

        // Create it
        const task = await taskServices.create(res.locals.userId, data);
        if (!task) {
            if (await shareServices.can(data.listId, res.locals.userId, "create")) {
                return res.status(400).json({ error: "Assigned user doesn't have access to this tasklist" });
            }
            if (await tasklistsServices.getById(data.listId, res.locals.userId)) {
                return res.status(403).json({ error: "You don't have permission to create tasks in this tasklist" });
            }
            return res.status(404).json({ error: "Tasklist with this ID doesn't exist" });
        }

        // Notify and return
        void realtime.notifyList(task.listId, "task.created", task);
        return res.status(201).json(task);

    } catch (err) {
        console.log(err);
        return res.status(500).json({ error: "Database error" })
    }
}

// PUT /task/:id
export async function update(req: Request, res: Response) {
    try {
        // Look if ID is Integer
        const id = parseId(req.params.id);
        if ( id === null ) {
            return res.status(400).json({ error: "Wrong ID type" });
        }

        // Look if body is valid
        const data = parseTaskUpdateBody(req.body);
        if ( data === null ) {
            return res.status(400).json({ error: "Wrong body type" });
        }

        // Look if it exists
        const task = await taskServices.update(id, res.locals.userId, data);
        if (!task) {
            const current = await taskServices.getById(id, res.locals.userId);
            if (current) {
                if (await shareServices.can(current.listId, res.locals.userId, "edit")) {
                    return res.status(400).json({ error: "Assigned user doesn't have access to this tasklist" });
                }
                return res.status(403).json({ error: "You don't have permission to edit this task" });
            }
            return res.status(404).json({ error: "Task with this ID doesn't exist" });
        }

        // Notify and return
        void realtime.notifyList(task.listId, "task.updated", task);
        return res.status(200).json(task);

    } catch (err) {
        console.log(err);
        return res.status(500).json({ error: "Database error" })
    }
}

// DELETE /task/:id
export async function remove(req: Request, res: Response) {
    try {
        // Look if ID is Integer
        const id = parseId(req.params.id);
        if ( id === null ) {
            return res.status(400).json({ error: "Wrong ID type" });
        }

        // Look if it exists
        const task = await taskServices.remove(id, res.locals.userId);
        if (!task) {
            if (await taskServices.getById(id, res.locals.userId)) {
                return res.status(403).json({ error: "You don't have permission to delete this task" });
            }
            return res.status(404).json({ error: "Task with this ID doesn't exist" });
        }

        // Notify and return
        void realtime.notifyList(task.listId, "task.deleted", task);
        res.status(200).json(task);

    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Database error" })
    }
}

