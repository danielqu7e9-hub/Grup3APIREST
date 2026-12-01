import express, { type Request, type Response, type NextFunction } from "express"
import tasklists from "./routes/tasklists.routes";
import task from "./routes/task.routes";
import auth from "./routes/auth.routes";
import { requireAuth } from "./middlewares/auth.middleware";
import { attachWebSocket } from "./realtime/socket";

const app = express();
const PORT = 15955;

app.use(express.json());

// MIDDLEWARE Log the requests 
app.use((req, res, next) => {
    console.log(req.method, req.url);
    next();
});

// ENDPOINT /status
app.get('/status', (req, res) => {
    res.json({status: "alive" });
});

// Router auth
app.use('/auth', auth);

// Router the tasklists
app.use('/tasklists', requireAuth, tasklists);

// Router task
app.use('/task', requireAuth, task);

// MIDDLEWARE Log errors
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.message);
    res.status(500).json({ message: "Error interno" });
});

// Listening and starting the app in this port
const server = app.listen(PORT, () => console.log(`Server on in port ${PORT}`))

// WebSocket /ws for the real time updates
attachWebSocket(server);
