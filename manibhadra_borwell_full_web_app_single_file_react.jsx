import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Upload, LogOut, BarChart3, Hammer, Fuel, Users, Banknote, NotepadText, DollarSign, ShieldCheck, Factory, Building2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

/**
 * Manibhadra Borwell – Full Web App (Single‑File)
 * - Login (uses the credentials you shared earlier)
 *   ID: MANIBHADRA@123  |  PASSWORD: SUMERSINH_90232074
 * - 3 Departments: Borewell, Finance, Personal
 * - Each department has 6 features:
 *   1) Worker Accounts (advance + notes)
 *   2) Daily Cash & Bank Transactions
 *   3) Bit & Hammer Accounts (types + prices)
 *   4) Diesel Accounts
 *   5) Personal Party Credit–Debit + notes
 *   6) Monthly Income–Profit Graph
 * - Backup & Restore (Export/Import all data as JSON)
 * - Responsive UI (PC + Mobile)
 * - Local-only storage (Indexed in localStorage for demo). Replace with API as needed.
 */

// ----------------------------- Utilities -----------------------------
const LS_KEY = "manibhadra_borwell_v1";
const AUTH_KEY = "manibhadra_auth";

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function rupees(n: number | string) {
  const num = typeof n === "string" ? Number(n || 0) : n || 0;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(num);
}

function todayISO() {
  const d = new Date();
  const tzOffsetMs = d.getTimezoneOffset() * 60000;
  const local = new Date(d.getTime() - tzOffsetMs);
  return local.toISOString().slice(0, 10);
}

// ----------------------------- Types -----------------------------

type WorkerAdvance = { id: string; date: string; name: string; amount: number; note?: string };

type CashBankTxn = { id: string; date: string; mode: "cash" | "bank"; purpose: string; inAmt: number; outAmt: number; note?: string };

type BitHammer = { id: string; date: string; item: string; type: string; qty: number; price: number; note?: string };

type Diesel = { id: string; date: string; liters: number; rate: number; amount: number; vehicle?: string; note?: string };

type PartyCD = { id: string; date: string; party: string; type: "credit" | "debit"; amount: number; note?: string };

type DepartmentKey = "Borewell" | "Finance" | "Personal";

type DeptData = {
  workers: WorkerAdvance[];
  cashbank: CashBankTxn[];
  bithammer: BitHammer[];
  diesel: Diesel[];
  party: PartyCD[];
};

type DB = Record<DepartmentKey, DeptData>;

const emptyDept: DeptData = { workers: [], cashbank: [], bithammer: [], diesel: [], party: [] };

const defaultDB: DB = {
  Borewell: { ...emptyDept },
  Finance: { ...emptyDept },
  Personal: { ...emptyDept },
};

// ----------------------------- Storage -----------------------------
function loadDB(): DB {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return structuredClone(defaultDB);
    const parsed = JSON.parse(raw);
    return {
      Borewell: { ...emptyDept, ...(parsed?.Borewell || {}) },
      Finance: { ...emptyDept, ...(parsed?.Finance || {}) },
      Personal: { ...emptyDept, ...(parsed?.Personal || {}) },
    } as DB;
  } catch {
    return structuredClone(defaultDB);
  }
}

function saveDB(db: DB) {
  localStorage.setItem(LS_KEY, JSON.stringify(db));
}

function isAuthed() {
  try {
    return localStorage.getItem(AUTH_KEY) === "1";
  } catch {
    return false;
  }
}

function setAuthed(v: boolean) {
  localStorage.setItem(AUTH_KEY, v ? "1" : "0");
}

// ----------------------------- UI Primitives -----------------------------
const Card: React.FC<{ className?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>> = ({ className = "", children, ...rest }) => (
  <div className={"bg-white/80 backdrop-blur border border-gray-200 rounded-2xl shadow-sm p-4 " + className} {...rest}>{children}</div>
);

const Label: React.FC<{ children: React.ReactNode; htmlFor?: string; className?: string }> = ({ children, htmlFor, className = "" }) => (
  <label htmlFor={htmlFor} className={"text-sm font-medium text-gray-700 " + className}>{children}</label>
);

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input {...props} className={(props.className || "") + " w-full rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"} />
);

const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => (
  <textarea {...props} className={(props.className || "") + " w-full rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"} />
);

const Button: React.FC<{ children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ children, className = "", ...rest }) => (
  <button {...rest} className={"inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-300 bg-gray-50 px-4 py-2 text-sm font-semibold hover:bg-gray-100 active:scale-[.99] " + className}>{children}</button>
);

const IconBadge: React.FC<{ icon: React.ReactNode; label: string; sub?: string }>
  = ({ icon, label, sub }) => (
  <div className="flex items-center gap-3">
    <div className="p-2 rounded-xl border bg-white">{icon}</div>
    <div>
      <div className="text-sm font-semibold">{label}</div>
      {sub && <div className="text-xs text-gray-500">{sub}</div>}
    </div>
  </div>
);

// ----------------------------- App -----------------------------
export default function App() {
  const [authed, setAuth] = useState<boolean>(isAuthed());
  const [db, setDb] = useState<DB>(() => loadDB());
  const [dept, setDept] = useState<DepartmentKey>("Borewell");

  useEffect(() => saveDB(db), [db]);

  const totals = useMemo(() => computeTotals(db[dept]), [db, dept]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-amber-50 via-white to-sky-50 text-gray-900">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <Header onLogout={() => { setAuthed(false); setAuth(false); }} />

        {!authed ? (
          <LoginCard onSuccess={() => { setAuthed(true); setAuth(true); }} />
        ) : (
          <div className="mt-6 grid grid-cols-1 xl:grid-cols-[260px,1fr] gap-6">
            <Card className="h-fit sticky top-4">
              <div className="flex items-center gap-2 mb-4">
                <Factory className="w-5 h-5" />
                <h2 className="text-base font-semibold">Departments</h2>
              </div>
              <div className="flex flex-col gap-2">
                {(["Borewell","Finance","Personal"] as DepartmentKey[]).map((d) => (
                  <Button
                    key={d}
                    onClick={() => setDept(d)}
                    className={`${dept===d?"bg-black text-white border-black":""} w-full justify-start`}
                  >
                    <Building2 className="w-4 h-4"/>{d}
                  </Button>
                ))}
              </div>

              <div className="mt-6">
                <BackupRestore db={db} setDb={setDb} />
              </div>
            </Card>

            <div className="flex flex-col gap-6">
              <Overview dept={dept} totals={totals} />
              <FeatureGrid
                dept={dept}
                db={db}
                setDb={setDb}
              />
              <MonthlyChart dept={dept} data={buildMonthlySeries(db[dept])} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------- Header -----------------------------
function Header({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-2xl bg-black text-white grid place-items-center font-bold">MB</div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Manibhadra Borwell</h1>
          <p className="text-xs text-gray-500 -mt-0.5">Full features · Secure backup · Mobile friendly</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-emerald-600"/>
        <Button onClick={onLogout} title="Logout" className="border-red-300 text-red-700 hover:bg-red-50">
          <LogOut className="w-4 h-4"/> Logout
        </Button>
      </div>
    </div>
  );
}

// ----------------------------- Login -----------------------------
function LoginCard({ onSuccess }: { onSuccess: () => void }) {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = id.trim() === "MANIBHADRA@123" && pw === "SUMERSINH_90232074";
    if (ok) {
      setAuthed(true);
      onSuccess();
    } else {
      setErr("Wrong ID or Password");
    }
  }

  return (
    <div className="max-w-md mx-auto mt-20">
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <h2 className="text-lg font-semibold">Login</h2>
          <div>
            <Label htmlFor="id">User ID</Label>
            <Input id="id" value={id} onChange={e=>setId(e.target.value)} placeholder="Enter User ID" />
          </div>
          <div>
            <Label htmlFor="pw">Password</Label>
            <Input id="pw" type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="Enter Password" />
          </div>
          {err && <div className="text-sm text-red-600">{err}</div>}
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500">Tip: Use your shared credentials</div>
            <Button type="submit" className="bg-black text-white border-black">Login</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

// ----------------------------- Overview -----------------------------
function computeTotals(d: DeptData) {
  const workerAdv = d.workers.reduce((s, r) => s + (r.amount || 0), 0);
  const cashIn = d.cashbank.reduce((s, r) => s + (r.inAmt || 0), 0);
  const cashOut = d.cashbank.reduce((s, r) => s + (r.outAmt || 0), 0);
  const bhSpend = d.bithammer.reduce((s, r) => s + (r.qty * r.price || 0), 0);
  const dieselSpend = d.diesel.reduce((s, r) => s + (r.amount || (r.liters * r.rate || 0)), 0);
  const partyCred = d.party.filter(p=>p.type==='credit').reduce((s,r)=>s+r.amount,0);
  const partyDeb = d.party.filter(p=>p.type==='debit').reduce((s,r)=>s+r.amount,0);
  const inflow = cashIn + partyDeb; // money received
  const outflow = cashOut + workerAdv + bhSpend + dieselSpend + partyCred; // expenses
  const profit = inflow - outflow;
  return { workerAdv, cashIn, cashOut, bhSpend, dieselSpend, partyCred, partyDeb, inflow, outflow, profit };
}

function Overview({ dept, totals }: { dept: DepartmentKey; totals: ReturnType<typeof computeTotals> }) {
  const items = [
    { icon: <Users className="w-4 h-4"/>, label: "Worker Advances", val: rupees(totals.workerAdv) },
    { icon: <Banknote className="w-4 h-4"/>, label: "Cash In / Out", val: `${rupees(totals.cashIn)} / ${rupees(totals.cashOut)}` },
    { icon: <Hammer className="w-4 h-4"/>, label: "Bit & Hammer Spend", val: rupees(totals.bhSpend) },
    { icon: <Fuel className="w-4 h-4"/>, label: "Diesel Spend", val: rupees(totals.dieselSpend) },
    { icon: <NotepadText className="w-4 h-4"/>, label: "Party Cr / Db", val: `${rupees(totals.partyCred)} / ${rupees(totals.partyDeb)}` },
    { icon: <DollarSign className="w-4 h-4"/>, label: "Estimated Profit", val: rupees(totals.profit) },
  ];
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5"/>
          <h2 className="text-base font-semibold">{dept} Overview</h2>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((it, i) => (
          <div key={i} className="rounded-2xl border bg-white p-3 flex items-center justify-between">
            <IconBadge icon={it.icon} label={it.label} />
            <div className="text-sm font-bold tabular-nums">{it.val}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ----------------------------- Feature Grid -----------------------------
function FeatureGrid({ dept, db, setDb }: { dept: DepartmentKey; db: DB; setDb: React.Dispatch<React.SetStateAction<DB>> }) {
  const d = db[dept];
  function update(fn: (x: DeptData) => DeptData) {
    setDb(prev => ({ ...prev, [dept]: fn(prev[dept]) }));
  }

  return (
    <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6">
      <WorkersCard rows={d.workers} onChange={(rows)=>update(dd=>({ ...dd, workers: rows }))} />
      <CashBankCard rows={d.cashbank} onChange={(rows)=>update(dd=>({ ...dd, cashbank: rows }))} />
      <BitHammerCard rows={d.bithammer} onChange={(rows)=>update(dd=>({ ...dd, bithammer: rows }))} />
      <DieselCard rows={d.diesel} onChange={(rows)=>update(dd=>({ ...dd, diesel: rows }))} />
      <PartyCard rows={d.party} onChange={(rows)=>update(dd=>({ ...dd, party: rows }))} />
      <NotesHelp />
    </div>
  );
}

// ----------------------------- Workers -----------------------------
function WorkersCard({ rows, onChange }: { rows: WorkerAdvance[]; onChange: (rows: WorkerAdvance[]) => void }) {
  const [form, setForm] = useState<Partial<WorkerAdvance>>({ date: todayISO() });
  function add() {
    if (!form.name || !form.amount) return;
    onChange([{ id: uid(), date: form.date || todayISO(), name: form.name.trim(), amount: Number(form.amount||0), note: form.note?.trim() }, ...rows]);
    setForm({ date: todayISO() });
  }
  function remove(id: string) { onChange(rows.filter(r=>r.id!==id)); }

  const total = rows.reduce((s,r)=>s+r.amount,0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <IconBadge icon={<Users className="w-4 h-4"/>} label="Worker Accounts" sub="Advances + Notes"/>
        <div className="text-xs">Total: <b>{rupees(total)}</b></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2 mb-3">
        <div className="lg:col-span-2">
          <Label>Name</Label>
          <Input value={form.name||""} onChange={e=>setForm({...form, name:e.target.value})} placeholder="Worker name"/>
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={form.date||todayISO()} onChange={e=>setForm({...form, date:e.target.value})}/>
        </div>
        <div>
          <Label>Advance (₹)</Label>
          <Input type="number" value={form.amount as any || ""} onChange={e=>setForm({...form, amount:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div className="lg:col-span-2">
          <Label>Note</Label>
          <Input value={form.note||""} onChange={e=>setForm({...form, note:e.target.value})} placeholder="Shift, site, etc."/>
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={add} className="bg-black text-white border-black">Add</Button>
      </div>

      <DataTable
        columns={["Date","Name","Advance","Note","Action"]}
        rows={rows.map(r=>[r.date, r.name, rupees(r.amount), r.note||"—", <RowDel key={r.id} onClick={()=>remove(r.id)} />])}
      />
    </Card>
  );
}

// ----------------------------- Cash & Bank -----------------------------
function CashBankCard({ rows, onChange }: { rows: CashBankTxn[]; onChange: (rows: CashBankTxn[]) => void }) {
  const [form, setForm] = useState<Partial<CashBankTxn>>({ date: todayISO(), mode: "cash" });
  function add() {
    if (!form.purpose || (!form.inAmt && !form.outAmt)) return;
    onChange([{ id: uid(), date: form.date || todayISO(), mode: form.mode!, purpose: form.purpose!.trim(), inAmt: Number(form.inAmt||0), outAmt: Number(form.outAmt||0), note: form.note?.trim() }, ...rows]);
    setForm({ date: todayISO(), mode: form.mode });
  }
  function remove(id: string) { onChange(rows.filter(r=>r.id!==id)); }

  const cashIn = rows.reduce((s,r)=>s+r.inAmt,0);
  const cashOut = rows.reduce((s,r)=>s+r.outAmt,0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <IconBadge icon={<Banknote className="w-4 h-4"/>} label="Cash & Bank" sub="Daily transactions"/>
        <div className="text-xs">In: <b>{rupees(cashIn)}</b> · Out: <b>{rupees(cashOut)}</b></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-2 mb-3">
        <div>
          <Label>Mode</Label>
          <select value={form.mode} onChange={e=>setForm({...form, mode: e.target.value as any})} className="w-full rounded-xl border border-gray-300 px-3 py-2">
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <Label>Purpose</Label>
          <Input value={form.purpose||""} onChange={e=>setForm({...form, purpose:e.target.value})} placeholder="Material, client payment, etc."/>
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={form.date||todayISO()} onChange={e=>setForm({...form, date:e.target.value})}/>
        </div>
        <div>
          <Label>Cash In (₹)</Label>
          <Input type="number" value={form.inAmt as any || ""} onChange={e=>setForm({...form, inAmt:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div>
          <Label>Cash Out (₹)</Label>
          <Input type="number" value={form.outAmt as any || ""} onChange={e=>setForm({...form, outAmt:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div>
          <Label>Note</Label>
          <Input value={form.note||""} onChange={e=>setForm({...form, note:e.target.value})} placeholder="optional"/>
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={add} className="bg-black text-white border-black">Add</Button>
      </div>

      <DataTable
        columns={["Date","Mode","Purpose","In","Out","Note","Action"]}
        rows={rows.map(r=>[r.date, r.mode, r.purpose, rupees(r.inAmt), rupees(r.outAmt), r.note||"—", <RowDel key={r.id} onClick={()=>remove(r.id)} />])}
      />
    </Card>
  );
}

// ----------------------------- Bit & Hammer -----------------------------
function BitHammerCard({ rows, onChange }: { rows: BitHammer[]; onChange: (rows: BitHammer[]) => void }) {
  const [form, setForm] = useState<Partial<BitHammer>>({ date: todayISO(), type: "Bit" });
  function add() {
    if (!form.item || !form.type || !form.qty || !form.price) return;
    onChange([{ id: uid(), date: form.date || todayISO(), item: form.item!.trim(), type: form.type as any, qty: Number(form.qty||0), price: Number(form.price||0), note: form.note?.trim() }, ...rows]);
    setForm({ date: todayISO(), type: form.type });
  }
  function remove(id: string) { onChange(rows.filter(r=>r.id!==id)); }
  const total = rows.reduce((s,r)=>s + r.qty*r.price,0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <IconBadge icon={<Hammer className="w-4 h-4"/>} label="Bit & Hammer" sub="Types + Prices"/>
        <div className="text-xs">Total: <b>{rupees(total)}</b></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2 mb-3">
        <div>
          <Label>Type</Label>
          <select value={form.type} onChange={e=>setForm({...form, type:e.target.value})} className="w-full rounded-xl border border-gray-300 px-3 py-2">
            <option>Bit</option>
            <option>Hammer</option>
            <option>Rod</option>
            <option>Other</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <Label>Item</Label>
          <Input value={form.item||""} onChange={e=>setForm({...form, item:e.target.value})} placeholder="Item name"/>
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={form.date||todayISO()} onChange={e=>setForm({...form, date:e.target.value})}/>
        </div>
        <div>
          <Label>Qty</Label>
          <Input type="number" value={form.qty as any || ""} onChange={e=>setForm({...form, qty:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div>
          <Label>Price (₹)</Label>
          <Input type="number" value={form.price as any || ""} onChange={e=>setForm({...form, price:Number(e.target.value)})} placeholder="0"/>
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={add} className="bg-black text-white border-black">Add</Button>
      </div>

      <DataTable
        columns={["Date","Type","Item","Qty","Price","Amount","Note","Action"]}
        rows={rows.map(r=>[r.date, r.type, r.item, r.qty, rupees(r.price), rupees(r.qty*r.price), r.note||"—", <RowDel key={r.id} onClick={()=>remove(r.id)} />])}
      />
    </Card>
  );
}

// ----------------------------- Diesel -----------------------------
function DieselCard({ rows, onChange }: { rows: Diesel[]; onChange: (rows: Diesel[]) => void }) {
  const [form, setForm] = useState<Partial<Diesel>>({ date: todayISO() });
  function add() {
    if (!form.liters || !form.rate) return;
    const amount = Number(form.amount || (Number(form.liters||0) * Number(form.rate||0)));
    onChange([{ id: uid(), date: form.date || todayISO(), liters: Number(form.liters||0), rate: Number(form.rate||0), amount, vehicle: form.vehicle?.trim(), note: form.note?.trim() }, ...rows]);
    setForm({ date: todayISO() });
  }
  function remove(id: string) { onChange(rows.filter(r=>r.id!==id)); }
  const total = rows.reduce((s,r)=>s + (r.amount || r.liters*r.rate),0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <IconBadge icon={<Fuel className="w-4 h-4"/>} label="Diesel Account" sub="Liters × Rate"/>
        <div className="text-xs">Total: <b>{rupees(total)}</b></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-2 mb-3">
        <div>
          <Label>Date</Label>
          <Input type="date" value={form.date||todayISO()} onChange={e=>setForm({...form, date:e.target.value})}/>
        </div>
        <div>
          <Label>Liters</Label>
          <Input type="number" value={form.liters as any || ""} onChange={e=>setForm({...form, liters:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div>
          <Label>Rate (₹/L)</Label>
          <Input type="number" value={form.rate as any || ""} onChange={e=>setForm({...form, rate:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div>
          <Label>Amount (₹)</Label>
          <Input type="number" value={form.amount as any || ((Number(form.liters||0)*Number(form.rate||0)).toString())} onChange={e=>setForm({...form, amount:Number(e.target.value)})} placeholder="auto"/>
        </div>
        <div className="lg:col-span-2">
          <Label>Vehicle / Machine</Label>
          <Input value={form.vehicle||""} onChange={e=>setForm({...form, vehicle:e.target.value})} placeholder="Truck, rig, etc."/>
        </div>
        <div>
          <Label>Note</Label>
          <Input value={form.note||""} onChange={e=>setForm({...form, note:e.target.value})} placeholder="optional"/>
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={add} className="bg-black text-white border-black">Add</Button>
      </div>

      <DataTable
        columns={["Date","Liters","Rate","Amount","Vehicle","Note","Action"]}
        rows={rows.map(r=>[r.date, r.liters, rupees(r.rate), rupees(r.amount || r.liters*r.rate), r.vehicle||"—", r.note||"—", <RowDel key={r.id} onClick={()=>remove(r.id)} />])}
      />
    </Card>
  );
}

// ----------------------------- Party Credit/Debit -----------------------------
function PartyCard({ rows, onChange }: { rows: PartyCD[]; onChange: (rows: PartyCD[]) => void }) {
  const [form, setForm] = useState<Partial<PartyCD>>({ date: todayISO(), type: "credit" });
  function add() {
    if (!form.party || !form.amount) return;
    onChange([{ id: uid(), date: form.date || todayISO(), party: form.party!.trim(), type: form.type!, amount: Number(form.amount||0), note: form.note?.trim() }, ...rows]);
    setForm({ date: todayISO(), type: form.type });
  }
  function remove(id: string) { onChange(rows.filter(r=>r.id!==id)); }

  const cred = rows.filter(r=>r.type==='credit').reduce((s,r)=>s+r.amount,0);
  const deb = rows.filter(r=>r.type==='debit').reduce((s,r)=>s+r.amount,0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <IconBadge icon={<NotepadText className="w-4 h-4"/>} label="Personal Party A/C" sub="Credit / Debit"/>
        <div className="text-xs">Cr: <b>{rupees(cred)}</b> · Db: <b>{rupees(deb)}</b></div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2 mb-3">
        <div>
          <Label>Type</Label>
          <select value={form.type} onChange={e=>setForm({...form, type:e.target.value as any})} className="w-full rounded-xl border border-gray-300 px-3 py-2">
            <option value="credit">Credit (we pay)</option>
            <option value="debit">Debit (we receive)</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <Label>Party</Label>
          <Input value={form.party||""} onChange={e=>setForm({...form, party:e.target.value})} placeholder="Name / company"/>
        </div>
        <div>
          <Label>Date</Label>
          <Input type="date" value={form.date||todayISO()} onChange={e=>setForm({...form, date:e.target.value})}/>
        </div>
        <div>
          <Label>Amount (₹)</Label>
          <Input type="number" value={form.amount as any || ""} onChange={e=>setForm({...form, amount:Number(e.target.value)})} placeholder="0"/>
        </div>
        <div>
          <Label>Note</Label>
          <Input value={form.note||""} onChange={e=>setForm({...form, note:e.target.value})} placeholder="Bill no, etc."/>
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={add} className="bg-black text-white border-black">Add</Button>
      </div>

      <DataTable
        columns={["Date","Type","Party","Amount","Note","Action"]}
        rows={rows.map(r=>[r.date, r.type, r.party, rupees(r.amount), r.note||"—", <RowDel key={r.id} onClick={()=>remove(r.id)} />])}
      />
    </Card>
  );
}

// ----------------------------- Notes / Help -----------------------------
function NotesHelp() {
  return (
    <Card>
      <h3 className="text-base font-semibold mb-2">Tips & Shortcuts</h3>
      <ul className="text-sm list-disc pl-5 space-y-1 text-gray-700">
        <li>All data is saved automatically to your browser. Use <b>Backup → Export</b> regularly.</li>
        <li>Switch departments from the left panel. Each department has its own records.</li>
        <li>Use the chart below to see month-wise income vs expenses.</li>
        <li>Ready for deploy on Vercel/GitHub. Backend API can be attached later if needed.</li>
      </ul>
    </Card>
  );
}

// ----------------------------- Monthly Chart -----------------------------
function buildMonthlySeries(d: DeptData) {
  // Sum by YYYY-MM from all streams
  const map = new Map<string, { month: string; income: number; expense: number }>();
  const add = (date: string, key: "income"|"expense", amt: number) => {
    const m = (date||todayISO()).slice(0,7);
    if (!map.has(m)) map.set(m, { month: m, income: 0, expense: 0 });
    (map.get(m) as any)[key] += amt || 0;
  };
  // income: cashbank.inAmt + party.debit; expense: cashbank.outAmt + workers.amount + diesel + bithammer
  d.cashbank.forEach(r=>{ add(r.date, "income", r.inAmt); add(r.date, "expense", r.outAmt); });
  d.party.forEach(r=>{ add(r.date, r.type==='debit'?"income":"expense", r.amount); });
  d.workers.forEach(r=> add(r.date, "expense", r.amount));
  d.diesel.forEach(r=> add(r.date, "expense", r.amount || r.liters*r.rate));
  d.bithammer.forEach(r=> add(r.date, "expense", r.qty*r.price));
  return Array.from(map.values()).sort((a,b)=>a.month.localeCompare(b.month));
}

function MonthlyChart({ dept, data }: { dept: DepartmentKey; data: { month: string; income: number; expense: number }[] }) {
  return (
    <Card>
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="w-5 h-5"/>
        <h3 className="text-base font-semibold">{dept} · Monthly Income vs Expense</h3>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ left: 12, right: 12, top: 12, bottom: 12 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip formatter={(v:any)=>rupees(v)} />
            <Line type="monotone" dataKey="income" strokeWidth={2} />
            <Line type="monotone" dataKey="expense" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

// ----------------------------- Data Table -----------------------------
function DataTable({ columns, rows }: { columns: (string|React.ReactNode)[]; rows: (React.ReactNode[])[] }) {
  return (
    <div className="overflow-auto border rounded-2xl">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            {columns.map((c,i)=>(<th key={i} className="px-3 py-2 text-left font-semibold whitespace-nowrap">{c}</th>))}
          </tr>
        </thead>
        <tbody>
          {rows.length===0 ? (
            <tr><td className="px-3 py-6 text-center text-gray-500" colSpan={columns.length}>No records yet</td></tr>
          ) : rows.map((r,ri)=> (
            <tr key={ri} className="odd:bg-white even:bg-gray-50">
              {r.map((cell,ci)=>(<td key={ci} className="px-3 py-2 align-top whitespace-nowrap">{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const RowDel: React.FC<{ onClick: ()=>void }> = ({ onClick }) => (
  <Button onClick={onClick} className="text-red-700 border-red-300 hover:bg-red-50">Delete</Button>
);

// ----------------------------- Backup / Restore -----------------------------
function BackupRestore({ db, setDb }: { db: DB; setDb: React.Dispatch<React.SetStateAction<DB>> }) {
  const fileRef = useRef<HTMLInputElement>(null);

  function doExport() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `manibhadra_backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function onImport(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        // basic shape check
        if (parsed && parsed.Borewell && parsed.Finance && parsed.Personal) {
          setDb(parsed as DB);
        } else {
          alert("Invalid backup file");
        }
      } catch {
        alert("Could not read file");
      } finally {
        if (fileRef.current) fileRef.current.value = "";
      }
    };
    reader.readAsText(file);
  }

  return (
    <div>
      <h3 className="text-sm font-semibold mb-2">Backup & Security</h3>
      <div className="flex flex-col gap-2">
        <Button onClick={doExport} className="justify-start"><Download className="w-4 h-4"/> Export Data (JSON)</Button>
        <Button onClick={()=>fileRef.current?.click()} className="justify-start"><Upload className="w-4 h-4"/> Import Data</Button>
        <input ref={fileRef} type="file" accept="application/json" onChange={onImport} className="hidden"/>
      </div>
    </div>
  );
}
