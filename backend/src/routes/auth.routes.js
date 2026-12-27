import express from 'express';
import { signUp, login, logOut, getSession, changePassword } from '../controllers/auth.controllers.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const authRoutes = express.Router();

authRoutes.post('/sign-up', signUp);
authRoutes.post('/login', login);
authRoutes.post('/logOut', logOut);
authRoutes.get('/me', getSession);
authRoutes.patch('/change-password', authMiddleware, changePassword);

export default authRoutes;
