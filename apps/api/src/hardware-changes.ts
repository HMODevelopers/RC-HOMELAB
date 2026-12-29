// Comparar sólo inventarios completos: un fallo de lectura no equivale a desaparición.
export function hardwareChanges(before:any,after:any):string[]{
 const result:string[]=[];
 if(!before?.errors?.findmnt&&!after?.errors?.findmnt&&Array.isArray(before?.mounts)&&Array.isArray(after?.mounts)){
  const old=new Map<string,string>(before.mounts.filter((x:any)=>typeof x?.target==='string').map((x:any)=>[x.target,x.source]));
  const next=new Map<string,string>(after.mounts.filter((x:any)=>typeof x?.target==='string').map((x:any)=>[x.target,x.source]));
  for(const [target,source] of old)if(!next.has(target))result.push('Montaje ausente: '+target);else if(next.get(target)!==source)result.push('Origen de montaje cambiado: '+target);
  for(const target of next.keys())if(!old.has(target))result.push('Nuevo montaje: '+target);
 }
 if(!before?.errors?.lsblk&&!after?.errors?.lsblk&&Array.isArray(before?.disks)&&Array.isArray(after?.disks)){
  const disks=(x:any)=>x.disks.filter((d:any)=>d?.type==='disk'&&typeof d.path==='string');
  const old=new Map<string,any>(disks(before).map((d:any)=>[d.path,d]));
  for(const disk of disks(after)){
   const prev=old.get(disk.path);
   if(!prev)result.push('Disco detectado: '+disk.path);
   else {
    if(prev.model!==disk.model||prev.size!==disk.size||prev.rota!==disk.rota)result.push('Inventario del disco cambió: '+disk.path);
    const signature=(s:any)=>JSON.stringify([s?.passed,s?.exitStatus,s?.attributes,s?.nvme,s?.error]);
    if(signature(prev.smart)!==signature(disk.smart))result.push('Indicadores SMART cambiaron: '+disk.path);
    old.delete(disk.path);
   }
  }
  for(const path of old.keys())result.push('Disco ausente: '+path);
 }
 return result.slice(0,100);
}
