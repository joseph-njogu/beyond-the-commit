// Local development adapter only. Do not deploy this Node server publicly.
import http from 'node:http';
import worker from '../dist/server/index.js';
const portArg=process.argv.indexOf('--port');
const port=Number(portArg>=0?process.argv[portArg+1]:process.env.PORT||4173);
http.createServer(async(req,res)=>{
 try{
  const origin='http://'+(req.headers.host||'127.0.0.1:'+port);
  const headers=new Headers(req.headers);
  // Local loopback development boundary; the hosted Worker uses Sites' real identity.
  headers.delete('oai-authenticated-user-id');headers.set('oai-authenticated-user-id','local-dev');
  const init={method:req.method,headers};
  if(req.method!=='GET'&&req.method!=='HEAD'){init.body=req;init.duplex='half'}
  const result=await worker.fetch(new Request(origin+req.url,init),process.env);
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Local development server error.')}
}).listen(port,'127.0.0.1',()=>console.log('Beyond the Commit local preview: http://127.0.0.1:'+port));
