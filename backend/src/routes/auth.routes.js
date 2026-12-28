import express from 'express';
import { signUp, login, logOut, getSession, changePassword, forgotPassword, resetPassword } from '../controllers/auth.controllers.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const authRoutes = express.Router();

authRoutes.post('/sign-up', signUp);
authRoutes.post('/login', login);
authRoutes.post('/logOut', logOut);
authRoutes.get('/me', getSession);
authRoutes.patch('/change-password', authMiddleware, changePassword);
authRoutes.post('/forgot-password', forgotPassword);
authRoutes.post('/reset-password', resetPassword);

export default authRoutes;
