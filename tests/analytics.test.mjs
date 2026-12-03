import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAnalytics} from '../lib/analytics-contract.mjs';
const off = {enabled:false,containerId:null,measurementId:null};
test('analytics stays disabled until complete configured IDs and flags agree', () => {
 assert.equal(validateAnalytics(off,{analyticsEnabled:false,adsEnabled:false}),off);
 assert.throws(()=>validateAnalytics({...off,enabled:true}),/actual Google IDs/);
 assert.throws(()=>validateAnalytics(off,{analyticsEnabled:true}),/flags must agree/);
});
test('analytics rejects executable, placeholder and advertising configuration', () => {
 for (const containerId of ['GTM-XXXXXX','javascript:alert(1)','GTM-TEST1234','GTM-ABC<script>']) assert.throws(()=>validateAnalytics({...off,containerId}));
 assert.throws(()=>validateAnalytics({...off,measurementId:'G-EXAMPLE123'}));
 assert.throws(()=>validateAnalytics(off,{analyticsEnabled:false,adsEnabled:true}),/Advertising is not approved/);
});
