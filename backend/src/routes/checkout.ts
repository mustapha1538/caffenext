import {Router} from 'express';
import {rateLimit} from 'express-rate-limit';
import {checkoutConfiguration,makeCheckoutQuote} from '../services/checkout-quotes.js';
import {placeOrder,sessionSubject} from '../services/orders.js';
// Guest checkout: no account is required. Quotes and orders are bound to the browser session.
export const checkoutRouter=Router();
checkoutRouter.get('/config',async(_req,res)=>{res.json(await checkoutConfiguration());});
checkoutRouter.post('/quote',async(req,res)=>{res.json(await makeCheckoutQuote(req.body,sessionSubject(req)));});
checkoutRouter.post('/orders',rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Trop de commandes envoyées. Patientez avant de réessayer.'}}),async(req,res)=>{const result=await placeOrder(req.body,sessionSubject(req));res.status(result.replayed?200:201).json(result);});
