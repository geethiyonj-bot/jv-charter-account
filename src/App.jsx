import React, { useEffect, useMemo, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import * as XLSX from 'xlsx'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import { LayoutDashboard, FileUp, Files, ShieldCheck, LogOut, Landmark, TrendingUp, Wallet, ReceiptText, AlertTriangle, Search, Download, Plus, RefreshCw, LockKeyhole, Menu, X } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts'

GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null
const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n)||0)
const demo = [
  {id:'d1',date:'2026-11-01',description:'Product sales',type:'income',amount:185000,source:'Demo'},
  {id:'d2',date:'2026-11-03',description:'Supplier purchases',type:'expense',amount:72000,source:'Demo'},
  {id:'d3',date:'2026-11-05',description:'Salaries',type:'expense',amount:38000,source:'Demo'},
  {id:'d4',date:'2026-11-09',description:'Customer payment',type:'income',amount:96000,source:'Demo'},
  {id:'d5',date:'2026-11-12',description:'Office rent',type:'expense',amount:18000,source:'Demo'},
  {id:'d6',date:'2026-11-18',description:'Software services',type:'expense',amount:8500,source:'Demo'},
]
const colors = ['#3b82f6','#13b89a','#f59e0b','#8b5cf6','#ef6b72']

const bibleVerses = [
  { text: "The Lord is my shepherd; I shall not want.", ref: "Psalm 23:1" },
  { text: "I can do all things through Christ which strengtheneth me.", ref: "Philippians 4:13" },
  { text: "Trust in the Lord with all thine heart; and lean not unto thine own understanding.", ref: "Proverbs 3:5" },
  { text: "Be strong and of a good courage; be not afraid.", ref: "Joshua 1:9" },
  { text: "With God all things are possible.", ref: "Matthew 19:26" },
  { text: "The Lord is my light and my salvation; whom shall I fear?", ref: "Psalm 27:1" },
  { text: "Let all your things be done with charity.", ref: "1 Corinthians 16:14" }
]
function VerseTicker(){
  const [index,setIndex] = useState(0)
  const [paused,setPaused] = useState(false)
  useEffect(()=>{
    if(paused) return
    const timer = window.setInterval(()=>setIndex(i=>(i+1)%bibleVerses.length),18000)
    return ()=>window.clearInterval(timer)
  },[paused])
  const change = step => setIndex(i=>(i+step+bibleVerses.length)%bibleVerses.length)
  return <section className="verse-ticker" aria-label="Daily Bible verses"
    onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}
    onFocus={()=>setPaused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false)}}>
    <div className="verse-symbol" aria-hidden="true">✦</div>
    <div className="verse-copy" aria-live="polite" aria-atomic="true">
      <div className="verse-label">A WORD OF FAITH</div>
      <p key={index} className="verse-text">“{bibleVerses[index].text}”</p>
      <span className="verse-reference">{bibleVerses[index].ref}</span>
    </div>
    <div className="verse-controls">
      <button type="button" aria-label="Previous Bible verse" onClick={()=>change(-1)}>‹</button>
      <span>{index+1} / {bibleVerses.length}</span>
      <button type="button" aria-label="Next Bible verse" onClick={()=>change(1)}>›</button>
    </div>
  </section>
}
function App(){
  const [session,setSession]=useState(null), [email,setEmail]=useState(''), [authMsg,setAuthMsg]=useState('')
  const [company,setCompany]=useState('J V Demo Company'), [companyId,setCompanyId]=useState('')
  const [rows,setRows]=useState(demo), [documents,setDocuments]=useState([]), [page,setPage]=useState('overview')
  const [busy,setBusy]=useState(false), [message,setMessage]=useState(''), [query,setQuery]=useState('')
  const [manual,setManual]=useState({date:new Date().toISOString().slice(0,10),description:'',type:'income',amount:''})
  const [mobile,setMobile]=useState(false)
  useEffect(()=>{
    if(!supabase) return
    supabase.auth.getSession().then(({data})=>setSession(data.session))
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s))
    return ()=>subscription.unsubscribe()
  },[])
  useEffect(()=>{ if(session) loadWorkspace() },[session])
  async function loadWorkspace(){
    if(!supabase||!session) return
    const {data:members}=await supabase.from('company_members').select('company_id, role, companies(id,name)').limit(1)
    if(members?.length){setCompanyId(members[0].company_id);setCompany(members[0].companies?.name||'My Company'); await loadData(members[0].company_id)}
  }
  async function loadData(cid){
    const [{data:tx},{data:docs}]=await Promise.all([
      supabase.from('transactions').select('*').eq('company_id',cid).order('date',{ascending:false}),
      supabase.from('documents').select('*').eq('company_id',cid).order('created_at',{ascending:false})
    ])
    if(tx) setRows(tx.map(x=>({...x,amount:Number(x.amount)})))
    if(docs) setDocuments(docs)
  }
  async function signIn(e){
    e.preventDefault(); if(!supabase){setAuthMsg('Add your Supabase URL and anon key to the Vercel environment variables first.');return}
    setBusy(true); const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}})
    setAuthMsg(error?.message||'Login link sent. Check your email.');setBusy(false)
  }
  async function signOut(){await supabase?.auth.signOut();setSession(null)}
  const income=rows.filter(x=>x.type==='income').reduce((a,x)=>a+Number(x.amount),0)
  const expense=rows.filter(x=>x.type==='expense').reduce((a,x)=>a+Number(x.amount),0)
  const profit=income-expense, margin=income?profit/income*100:0
  const monthly=useMemo(()=>{
    const m={}
    rows.forEach(r=>{const k=(r.date||'').slice(0,7)||'Unknown';m[k]??={month:k,income:0,expense:0};m[k][r.type]+=Number(r.amount)})
    return Object.values(m).sort((a,b)=>a.month.localeCompare(b.month))
  },[rows])
  const expenseBreakdown=useMemo(()=>{
    const m={};rows.filter(r=>r.type==='expense').forEach(r=>{const k=r.category||r.description||'Other';m[k]=(m[k]||0)+Number(r.amount)})
    return Object.entries(m).map(([name,value])=>({name,value}))
  },[rows])
  async function addTransaction(e){
    e.preventDefault(); const item={...manual,amount:Number(manual.amount),id:crypto.randomUUID(),source:'Manual entry'}
    if(!item.description||!item.amount||item.amount<=0){setMessage('Enter a description and a positive amount.');return}
    if(supabase&&session&&companyId){
      const {error}=await supabase.from('transactions').insert({company_id:companyId,date:item.date,description:item.description,type:item.type,amount:item.amount,source:'Manual entry'})
      if(error){setMessage(error.message);return} await loadData(companyId)
    }else setRows(prev=>[item,...prev])
    setManual({...manual,description:'',amount:''});setMessage('Transaction added.')
  }
  async function extractFile(file){
    const ext=file.name.split('.').pop().toLowerCase()
    if(ext==='csv'||ext==='xlsx'||ext==='xls'){
      const buf=await file.arrayBuffer(), wb=XLSX.read(buf,{type:'array'}), sheet=wb.Sheets[wb.SheetNames[0]]
      return XLSX.utils.sheet_to_json(sheet,{defval:''})
    }
    if(ext==='pdf'){
      const data=new Uint8Array(await file.arrayBuffer()), pdf=await getDocument({data}).promise
      let text=''
      for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p), content=await page.getTextContent();text+=content.items.map(x=>x.str).join(' ')+'\n'}
      return [{document_text:text.slice(0,30000),note:'PDF text extracted. Verify every figure manually; scanned PDFs need OCR.'}]
    }
    if(ext==='json') return JSON.parse(await file.text())
    if(ext==='txt'||ext==='xml'||ext==='sql') return [{text:(await file.text()).slice(0,30000)}]
    if(ext==='docx'||['png','jpg','jpeg','webp'].includes(ext)) return [{note:'File received. Automatic extraction for this format is not enabled in this starter version; enter or import its figures separately.'}]
    throw new Error('This file type is not supported.')
  }
  function findField(obj,keys){const k=Object.keys(obj).find(k=>keys.includes(k.toLowerCase().replace(/[\s_-]/g,'')));return k?obj[k]:''}
  async function uploadFiles(e){
    const files=[...e.target.files]; if(!files.length)return
    setBusy(true);setMessage('')
    for(const file of files){
      try{
        const parsed=await extractFile(file)
        let savedPath=null
        if(supabase&&session&&companyId){
          const path=`${companyId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
          const {error:upErr}=await supabase.storage.from('financial-documents').upload(path,file,{upsert:false})
          if(upErr) throw upErr
          savedPath=path
          const {error:dbErr}=await supabase.from('documents').insert({company_id:companyId,file_name:file.name,storage_path:path,file_type:file.type||file.name.split('.').pop(),status:'uploaded',extracted_preview:JSON.stringify(parsed).slice(0,5000)})
          if(dbErr) throw dbErr
        }
        const first=Array.isArray(parsed)?parsed[0]:parsed
        const imported=[]
        if(['csv','xlsx','xls'].includes(file.name.split('.').pop().toLowerCase())&&Array.isArray(parsed)){
          parsed.forEach(o=>{
            const amount=Number(String(findField(o,['amount','total','value','debit','credit'])).replace(/[₹,\s]/g,''))
            if(!Number.isFinite(amount)||amount<=0)return
            const date=findField(o,['date','transactiondate','voucherdate'])||new Date().toISOString().slice(0,10)
            const desc=findField(o,['description','particulars','narration','name','account'])||file.name
            const typeRaw=String(findField(o,['type','category','transactiontype'])||'').toLowerCase()
            const type=typeRaw.includes('expense')||typeRaw.includes('debit')?'expense':typeRaw.includes('income')||typeRaw.includes('credit')?'income':''
            if(type) imported.push({id:crypto.randomUUID(),date:String(date).slice(0,10),description:String(desc),type,amount,source:file.name})
          })
        }
        if(imported.length)setRows(prev=>[...imported,...prev])
        setDocuments(prev=>[{id:crypto.randomUUID(),file_name:file.name,status:'Uploaded',created_at:new Date().toISOString(),preview:JSON.stringify(first).slice(0,500)},...prev])
        setMessage(`${file.name}: uploaded/read. ${imported.length?imported.length+' rows imported.':'No transactions auto-imported; check the extracted preview and enter verified figures.'}`)
      }catch(err){setMessage(`${file.name}: ${err.message||'Could not process file'}`)}
    }
    if(companyId&&supabase) await loadData(companyId)
    setBusy(false);e.target.value=''
  }
  function downloadReport(){
    const report=`J V CHARTER ACCOUNT - FINANCIAL SUMMARY\nCompany: ${company}\nPeriod: ${monthly.map(x=>x.month).join(', ')}\nRevenue: ${money(income)}\nExpenses: ${money(expense)}\nProfit/(Loss): ${money(profit)}\nProfit margin: ${margin.toFixed(2)}%\n\nTransactions:\n${rows.map(r=>`${r.date},${r.description},${r.type},${r.amount}`).join('\n')}\n\nIMPORTANT: This is a system-generated management summary, not a statutory audit or certified financial statement. Verify source documents and accounting treatment with a qualified CA.`
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([report],{type:'text/plain'}));a.href=url;a.download='JV-Financial-Summary.txt';a.click();URL.revokeObjectURL(url)
  }
  const filtered=rows.filter(r=>(r.description||'').toLowerCase().includes(query.toLowerCase()))
  if(!session)return <main className="login-shell"><div className="login-wrap"><VerseTicker/><div className="login-card"><div className="brand-mark"><Landmark size={27}/></div><div className="eyebrow">FINANCIAL INTELLIGENCE PLATFORM</div><h1>J V <span>CHARTER ACCOUNT</span></h1><p>Understand every number. Protect every record.</p><form onSubmit={signIn}><label>Email address</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"/><button className="primary wide" disabled={busy}>{busy?'Sending…':'Send secure login link'}</button></form>{authMsg&&<div className="notice">{authMsg}</div>}<div className="login-foot"><LockKeyhole size={14}/> Private workspace • Access-controlled records</div><p className="small muted">For local preview, add Supabase credentials to .env. Demo data is shown only after sign-in is configured or in the app preview mode.</p><button className="text-button" onClick={()=>setSession({user:{email:'demo@local'}})}>Preview with sample data</button></div></div></main>
  return <div className="app-shell">
    <aside className={`sidebar ${mobile?'open':''}`}><div className="brand"><div className="brand-mark"><Landmark/></div><div><b>J V CHARTER</b><small>ACCOUNT & ANALYTICS</small></div><button className="mobile-close" onClick={()=>setMobile(false)}><X/></button></div>
      <div className="nav-label">WORKSPACE</div>
      {[['overview','Overview',LayoutDashboard],['documents','Documents & Upload',Files],['transactions','Transactions',ReceiptText],['security','Security centre',ShieldCheck]].map(([id,label,Icon])=><button key={id} className={`nav-item ${page===id?'active':''}`} onClick={()=>{setPage(id);setMobile(false)}}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-bottom"><div className="secure-tag"><ShieldCheck size={16}/><span><b>Protected workspace</b><small>Company data isolation</small></span></div><button className="nav-item" onClick={signOut}><LogOut size={18}/> Sign out</button></div>
    </aside>
    <main className="main-area"><header className="topbar"><button className="menu-button" onClick={()=>setMobile(true)}><Menu/></button><div><div className="eyebrow">COMPANY WORKSPACE</div><b>{company}</b></div><div className="top-right"><span className="status-dot"/> Secure session <div className="avatar">{(session.user?.email||'J')[0].toUpperCase()}</div></div></header>
    <div className="content"><VerseTicker/>
      <div className="page-heading"><div><div className="eyebrow">FINANCIAL CONTROL CENTRE</div><h2>{page==='overview'?'Financial overview':page==='documents'?'Documents & data import':page==='transactions'?'Transaction ledger':'Security centre'}</h2><p>Review financial activity, verify figures and prepare management insights.</p></div>{page==='overview'&&<button className="secondary" onClick={downloadReport}><Download size={16}/> Export summary</button>}</div>
      {message&&<div className="notice">{message}<button onClick={()=>setMessage('')}>×</button></div>}
      {page==='overview'&&<><div className="kpi-grid"><Kpi icon={TrendingUp} label="Total income / revenue" value={money(income)} tone="blue"/><Kpi icon={Wallet} label="Total expenses" value={money(expense)} tone="orange"/><Kpi icon={Landmark} label={profit>=0?'Net surplus / profit':'Net loss'} value={money(Math.abs(profit))} tone={profit>=0?'green':'red'}/><Kpi icon={ReceiptText} label="Profit margin" value={`${margin.toFixed(2)}%`} tone="purple"/></div>
        <div className="grid-two"><section className="panel"><div className="panel-head"><div><h3>Income vs expenses</h3><p>Grouped by month • INR</p></div><span className="tag">TREND</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month"/><YAxis tickFormatter={v=>`₹${Math.round(v/1000)}k`}/><Tooltip formatter={v=>money(v)}/><Legend/><Bar dataKey="income" name="Income" fill="#3b82f6" radius={[5,5,0,0]}/><Bar dataKey="expense" name="Expenses" fill="#f59e0b" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
        <section className="panel"><div className="panel-head"><div><h3>Expense categories</h3><p>Based on entered transaction descriptions</p></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={expenseBreakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{expenseBreakdown.map((x,i)=><Cell key={x.name} fill={colors[i%colors.length]}/>)}</Pie><Tooltip formatter={v=>money(v)}/><Legend/></PieChart></ResponsiveContainer></div></section></div>
        <section className="panel insight"><div className="insight-icon"><TrendingUp/></div><div><div className="eyebrow">AUTOMATIC OBSERVATION</div><h3>{profit>=0?'Income exceeds recorded expenses':'Recorded expenses exceed income'}</h3><p>{rows.length?`Based on ${rows.length} recorded entries, income is ${money(income)} and expenses are ${money(expense)}. ${income?'Recorded margin is '+margin.toFixed(2)+'%. ':''}Check that all bank, cash, tax, loan and investment records are included before relying on this result.`:'Add verified transactions or import a structured spreadsheet to generate observations.'}</p><small>System-generated observation • CA verification required</small></div></section>
        <section className="panel"><div className="panel-head"><div><h3>Recent transactions</h3><p>Latest recorded financial entries</p></div><button className="text-button" onClick={()=>setPage('transactions')}>View all →</button></div><TransactionTable rows={rows.slice(0,5)}/></section></>}
      {page==='documents'&&<><section className="panel upload-panel"><div className="upload-symbol"><FileUp size={28}/></div><h3>Upload company financial files</h3><p>PDF, XLSX, XLS, CSV, JSON, XML, SQL, TXT, DOCX and common image files</p><label className="primary upload-btn">{busy?'Processing…':'Choose files'}<input type="file" multiple disabled={busy} accept=".pdf,.xlsx,.xls,.csv,.json,.xml,.sql,.txt,.docx,.png,.jpg,.jpeg,.webp" onChange={uploadFiles}/></label><small>Files are stored privately when Supabase is configured. Scanned PDF OCR and DOCX/image extraction require an additional OCR service.</small></section><section className="panel"><h3>Uploaded documents</h3>{documents.length?documents.map((d,i)=><div className="document-row" key={d.id||i}><div className="file-icon"><Files/></div><div className="grow"><b>{d.file_name}</b><small>{d.status||'Uploaded'} • {d.created_at?new Date(d.created_at).toLocaleString():'Just now'}</small></div><span className="tag">RECEIVED</span></div>):<p className="muted">No documents uploaded yet.</p>}</section><section className="panel"><h3>Import format guidance</h3><p className="muted">For automatic transaction import, use a spreadsheet with columns such as Date, Description, Type (income/expense), Amount. PDF content is extracted as text for review; the system does not assume that every number in a PDF is a transaction.</p></section></>}
      {page==='transactions'&&<><section className="panel"><h3>Add verified transaction</h3><form className="entry-form" onSubmit={addTransaction}><input type="date" value={manual.date} onChange={e=>setManual({...manual,date:e.target.value})}/><input placeholder="Description / account head" value={manual.description} onChange={e=>setManual({...manual,description:e.target.value})} required/><select value={manual.type} onChange={e=>setManual({...manual,type:e.target.value})}><option value="income">Income</option><option value="expense">Expense</option></select><input type="number" min="0.01" step="0.01" placeholder="Amount ₹" value={manual.amount} onChange={e=>setManual({...manual,amount:e.target.value})} required/><button className="primary"><Plus size={16}/> Add</button></form></section><section className="panel"><div className="panel-head"><div><h3>All transactions</h3><p>Income and expense ledger</p></div><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search entries"/></div></div><TransactionTable rows={filtered}/></section></>}
      {page==='security'&&<><div className="kpi-grid"><Kpi icon={ShieldCheck} label="Access model" value="RLS policies" tone="green"/><Kpi icon={LockKeyhole} label="Document bucket" value="Private" tone="blue"/><Kpi icon={AlertTriangle} label="Live IDS / IPS" value="Not configured" tone="orange"/><Kpi icon={RefreshCw} label="Audit events" value="Schema ready" tone="purple"/></div><section className="panel"><h3>Security status & limitations</h3><div className="security-list"><p><ShieldCheck/> Supabase authentication is used for signed-in users.</p><p><ShieldCheck/> Database row-level security isolates company records through company membership.</p><p><ShieldCheck/> Financial files are stored in a private bucket, not public URLs.</p><p className="warning"><AlertTriangle/> This starter does not yet include a live network IDS/IPS, malware scanner, automated attack blocking or administrator alert service. Those require server-side monitoring and deployment configuration.</p><p className="warning"><AlertTriangle/> Never upload real customer bank statements until you have configured access policies, backups, retention, consent and security review.</p></div></section></>}
      <footer>J V CHARTER ACCOUNT <span>•</span> Financial decision support, not a substitute for a qualified Chartered Accountant's review.</footer>
    </div></main>
  </div>
}
function Kpi({icon:Icon,label,value,tone}){return <div className="kpi"><div className={`kpi-icon ${tone}`}><Icon size={20}/></div><div><small>{label}</small><strong>{value}</strong></div></div>}
function TransactionTable({rows}){return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th className="right">Amount</th></tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={r.id||i}><td>{r.date}</td><td>{r.description}</td><td><span className={`type ${r.type}`}>{r.type}</span></td><td className={`right amount ${r.type}`}>{money(r.amount)}</td></tr>):<tr><td colSpan="4" className="empty">No transactions found.</td></tr>}</tbody></table></div>}
export default App
