import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeNumber,sliderValue,keyboardValue} from '../src/numeric-control.js';
test('direct inputs are exact and bounded, independent of slider step',()=>{
 for(const text of ['', ' ', '-', 'NaN','Infinity','1abc'])assert.equal(normalizeNumber(text,-273.15,100),null);
 for(const n of [-273.15,-100.125,-100,-50,0,50,100])assert.equal(normalizeNumber(String(n),-273.15,100),n);
 assert.equal(normalizeNumber('-300',-273.15,100),-273.15);
 assert.equal(normalizeNumber('1.2345',.5,2),1.2345);
 assert.equal(normalizeNumber('5',.5,2),2);
});
test('slider uses its original step or integer Celsius with exact endpoint',()=>{
 const t={min:-273.15,step:1,stepOrigin:0};
 for(const n of [-273,-100,-50,0,50,100])assert.equal(sliderValue(n,t,100),n);
 assert.equal(sliderValue(-273.15,t,100),-273.15);
 assert.equal(sliderValue(-99.74,t,100),-100);
 assert.equal(sliderValue(.34,{min:.2,step:.1},1.5),.3);
 assert.equal(sliderValue(1.03,{min:0,step:.1},1.03),1.03);
});
test('keyboard adjustments preserve steps and endpoint including off-grid values',()=>{
 const t={min:-273.15,step:1,stepOrigin:0};
 assert.equal(keyboardValue(-273.15,t,100,'ArrowRight'),-273);
 assert.equal(keyboardValue(-273,t,100,'ArrowLeft'),-273.15);
 assert.equal(keyboardValue(-100.25,t,100,'ArrowRight'),-100);
 assert.equal(keyboardValue(-100.25,t,100,'ArrowLeft'),-101);
 assert.equal(keyboardValue(0,t,100,'Home'),-273.15);
 assert.equal(keyboardValue(0,t,100,'End'),100);
});
