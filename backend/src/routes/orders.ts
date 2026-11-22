import {Router} from 'express';
import {z} from 'zod';
import {requireAuth,requireAdmin} from '../middleware/auth.js';
import {customerOrder,orderByAttempt,listOrders,sessionSubject} from '../services/orders.js';
import {adminOrder,updateAdminOrder,deleteAdminOrder} from '../services/admin-orders.js';
import {adminDashboard} from '../services/admin-dashboard.js';
import {listCustomers} from '../services/admin-customers.js';
// Guests can reopen orders placed from their own browser session (confirmation page, retry recovery).
export const ordersRouter=Router();
ordersRouter.get('/by-attempt/:key',async(req,res)=>{res.json({order:await orderByAttempt(z.string().uuid().parse(req.params.key),sessionSubject(req))});});
ordersRouter.get('/:id',async(req,res)=>{res.json({order:await customerOrder(req.params.id as string,sessionSubject(req))});});
export const adminOrdersRouter=Router();adminOrdersRouter.use(requireAuth,requireAdmin);
adminOrdersRouter.get('/customers',async(req,res)=>{res.json(await listCustomers(req.query));});
adminOrdersRouter.get('/dashboard',async(_req,res)=>{res.json(await adminDashboard());});
adminOrdersRouter.get('/orders',async(req,res)=>{res.json(await listOrders(req.query));});
adminOrdersRouter.get('/orders/:id',async(req,res)=>{res.json({order:await adminOrder(req.params.id as string)});});
adminOrdersRouter.delete('/orders/:id',async(req,res)=>{res.json(await deleteAdminOrder(req.params.id as string,req.body));});
adminOrdersRouter.patch('/orders/:id',async(req,res)=>{res.json({order:await updateAdminOrder(req.params.id as string,req.body,res.locals.user.id)});});
