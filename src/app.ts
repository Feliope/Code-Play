import "dotenv/config";
import express from 'express';
import cors from 'cors';
import userRoutes from './routes/userRoutes';
import itemRoutes from "./routes/itemRoutes";
import badgeRoutes from "./routes/badgeRoutes";
import trophyRoutes from "./routes/trophyRoutes";
import problemRoutes from "./routes/problemRoutes";

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/user', userRoutes);
app.use('/api/item', itemRoutes);
app.use('/api/badge', badgeRoutes);
app.use('/api/trophy', trophyRoutes);
app.use('/api/problem', problemRoutes);

export default app;