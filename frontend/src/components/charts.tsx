import { Area,AreaChart,Bar,BarChart,CartesianGrid,Cell,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis } from 'recharts'
import { format,parseISO } from 'date-fns'
import type { Count } from '../types/model'
import { Empty } from './shared'
const statusColor: Record<string,string> = {
  Pending:'var(--warning)', 'In Progress':'var(--accent)', Resolved:'var(--success)',
  Closed:'var(--neutral)', Rejected:'var(--danger)', Completed:'var(--success)', Cancelled:'var(--danger)',
}
const tip = {background:'var(--elevated)',color:'var(--ink)',border:'1px solid var(--line)',borderRadius:10,fontSize:13}
const tick = {fontSize:12,fill:'var(--muted)'}
const animation = {isAnimationActive:'auto' as const,animationDuration:240,animationBegin:0}
export function Trend({ data }: { data:Count[] }) {
  if (!data.length) return <Empty description="Monthly submissions will appear here."/>
  const month = (v:string) => format(parseISO(v + '-01'),'MMM yy')
  return <div className="chart" role="img" aria-label="Monthly complaint counts"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <AreaChart data={data} margin={{top:12,right:16,left:0,bottom:3}}><defs><linearGradient id="complaint-area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--accent)" stopOpacity={.3}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={.025}/></linearGradient></defs><CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4"/>
    <XAxis dataKey="name" tickFormatter={month} tickLine={false} axisLine={false} tick={tick}/><YAxis allowDecimals={false} width={34} tickLine={false} axisLine={false} tick={tick}/>
    <Tooltip labelFormatter={v => month(String(v))} contentStyle={tip} itemStyle={{color:'var(--ink)'}}/><Area dataKey="value" name="Complaints" type="monotone" stroke="var(--accent)" strokeWidth={2.5} fill="url(#complaint-area)" {...animation}/></AreaChart>
  </ResponsiveContainer></div>
}
export function Bars({ data, name = 'Complaints' }: { data:Count[]; name?:string }) {
  if (!data.length) return <Empty description="There are no matching records yet."/>
  return <div className="chart chart-bars" role="img" aria-label={name + ' by group'} style={{height:Math.max(180,data.length * 31 + 32)}}><ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <BarChart data={data} layout="vertical" margin={{right:20,left:0,top:4,bottom:0}}><CartesianGrid horizontal={false} stroke="var(--line)" strokeDasharray="4 4"/>
    <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={tick}/>
    <YAxis type="category" dataKey="name" width={114} tickLine={false} axisLine={false} tick={tick}/>
    <Tooltip contentStyle={tip} itemStyle={{color:'var(--ink)'}} cursor={{fill:'var(--hover)'}}/><Bar dataKey="value" name={name} fill="var(--teal)" maxBarSize={15} radius={[0,4,4,0]} {...animation}/></BarChart>
  </ResponsiveContainer></div>
}
export function StatusChart({ data }: { data:Count[] }) {
  const total = data.reduce((sum,row) => sum + row.value,0)
  if (!total) return <Empty description="Status counts will appear when records are available."/>
  return <div className="status-chart"><div className="donut" role="img" aria-label={'Status distribution, ' + total + ' total'}><ResponsiveContainer width="100%" height="100%" minWidth={0}><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="88%" paddingAngle={2} stroke="none" {...animation}>{data.map(r => <Cell key={r.name} fill={statusColor[r.name] ?? 'var(--neutral)'}/>)}</Pie><Tooltip contentStyle={tip} itemStyle={{color:'var(--ink)'}}/></PieChart></ResponsiveContainer><div className="donut-total"><strong>{total}</strong><small>Total records</small></div></div>
    <ul className="legend">{data.map(r => <li key={r.name}><i style={{background:statusColor[r.name] ?? 'var(--neutral)'}}/>{r.name}<strong>{r.value}</strong></li>)}</ul></div>
}


