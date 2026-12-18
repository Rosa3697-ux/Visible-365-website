import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../GitHub/Visible-365-website/waas/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/bootAuth\(\)\.catch\([^\n]*\);/,'');
function fixture(){
 const nodes=new Map();
 const document={documentElement:{},querySelector(s){if(!nodes.has(s))nodes.set(s,{});return nodes.get(s)},addEventListener(){}};
 const ctx=vm.createContext({document,URL,Intl,Date,sessionStorage:{getItem(){return null}}});
 vm.runInContext(script,ctx);
 vm.runInContext("token='fixture';me={account:{business_name:'Test Business',intake_state:'submitted'},order:{stage:'requested'},project:{stage:'design'},requests:[],activity:[],admin:false}",ctx);
 return {ctx,nodes};
}
test('activity view distinguishes empty history and safely renders recorded updates in both languages',()=>{
 const {ctx,nodes}=fixture();
 vm.runInContext("tab='activity';render()",ctx);
 assert.match(nodes.get('#view').innerHTML,/No activity has been recorded yet/);
 assert.doesNotMatch(nodes.get('#view').innerHTML,/data-tab="admin"/);
 vm.runInContext("me.activity=[{category:'website',details:'<img src=x onerror=alert(1)>',created_at:'2026-12-17T15:00:00Z'}];render()",ctx);
 assert.match(nodes.get('#view').innerHTML,/&lt;img src=x onerror=alert\(1\)&gt;/);
 assert.doesNotMatch(nodes.get('#view').innerHTML,/<img src=x/);
 vm.runInContext("lang='es';render()",ctx);
 assert.match(nodes.get('#view').innerHTML,/Trabajo realizado y actividad/);
});
test('project progress does not require payment, and only MFA-derived admin state reveals staff tab',()=>{
 const {ctx,nodes}=fixture();
 vm.runInContext("tab='overview';me.project.stage='live';render()",ctx);
 assert.match(nodes.get('#view').innerHTML,/Your website is live/);
 vm.runInContext("me.admin=true;render()",ctx);
 assert.match(nodes.get('#view').innerHTML,/data-tab="admin"/);
 const form=vm.runInContext("staffActivityForm({user_id:'fictional'})",ctx);
 assert.match(form,/data-action="admin_activity"/);
 assert.doesNotMatch(form,/value="live"/);
});
