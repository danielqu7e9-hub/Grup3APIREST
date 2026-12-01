import { Router } from "express";
import * as tasklistsControllers from "../controllers/tasklists.controllers"
import * as shareControllers from "../controllers/share.controllers"

const router = Router();

// GET /tasklists
router.get('/', tasklistsControllers.getAll);

// GET /tasklists/:id
router.get('/:id', tasklistsControllers.getById);

// POST /tasklists
router.post('/', tasklistsControllers.create);

// PUT /tasklists/:id
router.put('/:id', tasklistsControllers.update);

// DELETE /tasklists/:id
router.delete('/:id', tasklistsControllers.remove);

// GET /tasklists/:id/share/members
router.get('/:id/share/members', shareControllers.getAll);

// GET /tasklists/:id/share/codes
router.get('/:id/share/codes', shareControllers.getCodes);

// POST /tasklists/:id/share/code
router.post('/:id/share/code', shareControllers.createCode);

// PUT /tasklists/:id/share/codes/:code
router.put('/:id/share/codes/:code', shareControllers.updateCode);

// DELETE /tasklists/:id/share/codes/:code
router.delete('/:id/share/codes/:code', shareControllers.removeCode);

// POST /tasklists/join
router.post('/join', shareControllers.join);

// PUT /tasklists/:id/share/members/:userId
router.put('/:id/share/members/:userId', shareControllers.update);

// DELETE /tasklists/:id/share/members/:userId
router.delete('/:id/share/members/:userId', shareControllers.remove);

export default router;