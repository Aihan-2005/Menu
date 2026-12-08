const test=require('node:test');
const assert=require('node:assert/strict');
const config=require('../next.config.js');
test('same origin /api proxy points to configured backend',async()=>{
 const old=process.env.BACKEND_URL;
 try{process.env.BACKEND_URL='http://127.0.0.1:5000';assert.deepEqual(await config.rewrites(),[{source:'/api/:path*',destination:'http://127.0.0.1:5000/api/:path*'}]);process.env.BACKEND_URL='https://api.example.test/api';await assert.rejects(config.rewrites());}finally{if(old===undefined)delete process.env.BACKEND_URL;else process.env.BACKEND_URL=old;}
});
