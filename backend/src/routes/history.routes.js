import express from "express";
import { getHistory } from "../controllers/history.controllers.js";

const historyRoutes = express.Router();

historyRoutes.get('/history', getHistory);

export default historyRoutes;