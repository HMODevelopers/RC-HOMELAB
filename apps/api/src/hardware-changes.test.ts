import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { hardwareChanges } from './hardware-changes';

test('B04 distingue cambios reales de consultas fallidas',()=>{
 const before={errors:{},mounts:[{target:'/data',source:'/dev/a'}],disks:[{path:'/dev/a',type:'disk',smart:{passed:true,attributes:[{id:197,raw:0}]}}]};
 const changed={errors:{},mounts:[],disks:[{path:'/dev/a',type:'disk',smart:{passed:true,attributes:[{id:197,raw:1}]}}]};
 assert.ok(hardwareChanges(before,changed).includes('Montaje ausente: /data'));
 assert.ok(hardwareChanges(before,changed).includes('Indicadores SMART cambiaron: /dev/a'));
 assert.deepEqual(hardwareChanges(before,{errors:{findmnt:'error',lsblk:'error'},mounts:[],disks:[]}),[]);
});
