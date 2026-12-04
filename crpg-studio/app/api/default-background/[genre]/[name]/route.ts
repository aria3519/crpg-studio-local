import { NextResponse } from 'next/server';
import { assetExists, serveAsset } from '../../../_lib/serve-asset';
import path from 'node:path';
export const runtime='nodejs';
export async function GET(request:Request,{params}:{params:Promise<{genre:string;name:string}>}) {
 const {genre,name}=await params;
 if(!['fantasy'].includes(genre)||!/^[a-z0-9-]+$/.test(name))return new NextResponse('Not found',{status:404});
 // Backgrounds are PNG, or WebP for the ones added later.
 const base=path.join(process.cwd(),'public','_default_backgrounds',genre,name);
 const webp=!await assetExists(request,base+'.png')&&await assetExists(request,base+'.webp');
 return serveAsset(request,base+(webp?'.webp':'.png'),webp?'image/webp':'image/png','Background image missing');
}
