import test from 'node:test';
import assert from 'node:assert/strict';
import {parseEnv} from 'node:util';
import {productionSettings,replaceSettings} from '../../scripts/configure-live.js';
test('production settings enable generation and reviewed publication without authorizing paid inference',()=>{
 const x=productionSettings({PAYSTACK_PUBLIC_KEY:'pk_live_example'}, {}, {PAYSTACK_MODE:'invalid'});
 for(const k of ['PERSONAL_GENERATE','AUTO_GENERATE','WORKER_GENERATE','WORKER_DAILY_SCHEDULE','AUTO_PUBLISH'])assert.equal(x.worker[k],'true');
 assert.equal(x.worker.VIDEO_AI_PROVIDER,'wan');assert.equal(x.worker.VIDEO_AI_ALLOW_PAID,'false');assert.equal(x.frontend.PAYSTACK_MODE,'live');assert.equal(x.frontend.PAYSTACK_PUBLIC_KEY,'pk_live_example');
});
test('configuration repairs duplicate modes and preserves unrelated secret values without exposing them',()=>{
 const source='WORKER_TOKEN=private-fixture\nPAYSTACK_MODE=bad\nPAYSTACK_MODE=test\n# comment\n';const result=replaceSettings(source,{PAYSTACK_MODE:'live'});assert.equal(parseEnv(result).WORKER_TOKEN,'private-fixture');assert.equal(parseEnv(result).PAYSTACK_MODE,'live');assert.equal(result.match(/PAYSTACK_MODE=/g).length,1);
 assert.throws(()=>productionSettings({PAYSTACK_PUBLIC_KEY:'pk_test_fixture'},{},{}),/matching live/);
});
