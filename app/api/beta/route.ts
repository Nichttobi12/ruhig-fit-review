export async function POST(req:Request){
 if(req.headers.get('origin')!==process.env.APP_ORIGIN)return Response.json({error:'Ungültige Herkunft'},{status:403});
 if(Number(req.headers.get('content-length'))>5000)return Response.json({error:'Anfrage zu groß'},{status:413});
 let body:unknown;try{const raw=await req.text();if(raw.length>5000)return Response.json({error:'Anfrage zu groß'},{status:413});body=JSON.parse(raw)}catch{return Response.json({error:'Bitte Angaben prüfen.'},{status:400})}
 const upstream=await fetch(`${process.env.SUPABASE_INTERNAL_URL||process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/fitwars-api/beta`,{method:'POST',headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,'Content-Type':'application/json',...(req.headers.get('cf-connecting-ip')?{'x-forwarded-for':req.headers.get('cf-connecting-ip')!}:{})},body:JSON.stringify(body),cache:'no-store'});
 return new Response(upstream.body,{status:upstream.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
}

export async function GET(req:Request){const r=await fetch(`${process.env.SUPABASE_INTERNAL_URL||process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/fitwars-api/beta${new URL(req.url).searchParams.get('challenge')==='1'?'?challenge=1':''}`,{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,...(req.headers.get('cf-connecting-ip')?{'x-forwarded-for':req.headers.get('cf-connecting-ip')!}:{})},cache:'no-store'});return new Response(r.body,{status:r.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
