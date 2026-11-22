import test from 'node:test';
import assert from 'node:assert/strict';
import {moroccanPhone,shippingAddressInput,orderUpdateInput} from '../validators/checkout.js';
import {verifyCheckoutQuote} from '../services/checkout-quotes.js';
import {HttpError} from '../utils/http-error.js';
test('malformed quote signatures fail safely without byte-length comparison errors',()=>{
 const previous=process.env.SESSION_SECRET;process.env.SESSION_SECRET='k'.repeat(64);
 try{assert.throws(()=>verifyCheckoutQuote('e30.'+'é'.repeat(43),'user',{items:[],subtotalCentimes:0,shippingFeeCentimes:3000,totalCentimes:3000,currency:'MAD',country:'MA',paymentMethod:'cod'}),error=>error instanceof HttpError&&error.status===409);}
 finally{if(previous===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=previous;}
});
test('Morocco delivery phones normalize without accepting foreign or malformed numbers',()=>{
 assert.equal(moroccanPhone.parse('06 12 34 56 78'),'+212612345678');
 assert.equal(moroccanPhone.parse('00212 612-345-678'),'+212612345678');
 for(const phone of ['+33612345678','0612','not a phone'])assert.equal(moroccanPhone.safeParse(phone).success,false);
});
test('checkout rejects unsupported delivery countries and malformed postal codes',()=>{
 const address={name:'Fixture',phone:'0612345678',addressLine1:'10 Test Street',city:'Test City',country:'MA'};
 assert.equal(shippingAddressInput.safeParse(address).success,true);
 assert.equal(shippingAddressInput.safeParse({...address,country:'US'}).success,false);
 assert.equal(shippingAddressInput.safeParse({...address,postalCode:'abc'}).success,false);
});
test('order administration requires one versioned action rather than arbitrary payment changes',()=>{
 assert.equal(orderUpdateInput.safeParse({status:'confirmed',expectedVersion:0}).success,true);
 assert.equal(orderUpdateInput.safeParse({markCashCollected:true,expectedVersion:2}).success,true);
 for(const body of [{status:'confirmed'},{expectedVersion:0},{status:'delivered',markCashCollected:true,expectedVersion:0},{paymentStatus:'paid',expectedVersion:0}])assert.equal(orderUpdateInput.safeParse(body).success,false);
});
