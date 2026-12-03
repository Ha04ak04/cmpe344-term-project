import { useQuery } from '@tanstack/react-query'
import { Activity,BarChart3,CalendarDays,CheckCircle2,ClipboardList,Hourglass,Plus,Users,Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import { useList,useSession } from '../../hooks/data'
import { PageLink,Panel,Stat } from '../../components/shared'
import { Ready } from '../../components/ready'
import { Button } from '../../components/ui/button'
import { DataTable } from '../../components/table'
import { Bars,StatusChart,Trend } from '../../components/charts'
import { complaintColumns } from '../complaints/pages'
import { repairColumns } from '../repairs/pages'
import { can } from '../../types/model'

const latest=<T extends {CreatedAt:string|null}>(rows:T[])=>[...rows].sort((a,b)=>(b.CreatedAt ?? '').localeCompare(a.CreatedAt ?? '')).slice(0,5)
export function Dashboard(){
  return can(useSession().data!.role,'management') ? <ManagementDashboard/>:<PersonalDashboard/>
}
function WorkspaceHero({title, description, children}: {title:string;description:string;children:React.ReactNode}) {
  const today = new Date()
  return <section className="workspace-hero">
    <div className="hero-copy">
      <time dateTime={today.toISOString()}><CalendarDays size={15}/>{new Intl.DateTimeFormat(undefined,{dateStyle:'long'}).format(today)}</time>
      <h1>{title}</h1><p>{description}</p>
      <div className="actions">{children}</div>
    </div>
    <img src="/city-grid.svg" alt=""/>
  </section>
}
function ManagementDashboard(){
  const metrics=useQuery({queryKey:['overview'],queryFn:({signal})=>api.overview(signal)})
  const complaints=useList('complaints'),repairs=useList('repairs'),categories=useList('categories'),links=useList('complaint-categories'),citizens=useList('citizens'),workers=useList('workers'),employees=useList('employees')
  return <><WorkspaceHero title="City Operations Overview" description="Monitor complaints, maintenance, and municipal workloads in one workspace.">
    <Button asChild variant="outline"><Link to="/analytics"><BarChart3 size={17}/> View analytics</Link></Button><Button asChild><Link to="/complaints/new"><Plus size={17}/> New complaint</Link></Button>
  </WorkspaceHero><Ready queries={[metrics,complaints,repairs,categories,links,citizens,workers,employees]}>{(m,complaints,repairs,categories,links,citizens,workers,employees)=><>
    <div className="stat-grid">
      <Stat name="Total complaints" value={m.complaints} icon={ClipboardList} note="Across all statuses"/>
      <Stat name="Pending complaints" value={m.pending} icon={Hourglass} note="Awaiting action" tone="amber"/>
      <Stat name="In progress" value={m.inProgress} icon={Activity} note="Currently being addressed"/>
      <Stat name="Resolved complaints" value={m.resolved} icon={CheckCircle2} note="Marked resolved" tone="green"/>
      <Stat name="Active repairs" value={repairs.filter(r => r.Status === 'Pending' || r.Status === 'In Progress').length} icon={Wrench} note="Pending or in progress"/><Stat name="Completed repairs" value={m.completed} icon={CheckCircle2} note="Marked completed" tone="green"/><Stat name="Registered citizens" value={m.citizens} icon={Users} note="Citizen profiles"/><Stat name="Municipal workers" value={m.workers} icon={Users} note="Worker profiles" tone="violet"/>
    </div><div className="dashboard-grid"><Panel title="Complaint activity" description="Complaints submitted by month"><Trend data={m.trend}/></Panel><Panel title="Complaint status" description="Distribution across all complaints"><StatusChart data={m.complaintStatuses}/></Panel></div>
    <Panel title="Recent complaints" action={<PageLink to="/complaints">View complaints</PageLink>}><DataTable compact rows={latest(complaints)} columns={complaintColumns({categories,'complaint-categories':links,citizens,workers,employees},true,true)}/></Panel>
    <Panel title="Recent repairs" action={<PageLink to="/repairs">View repairs</PageLink>}><DataTable compact rows={latest(repairs)} columns={repairColumns(workers,true)}/></Panel>
    <div className="two-grid operations-grid">
      <Panel title="Complaints by category"><Bars data={m.categories} name="Complaints"/></Panel>
      <Panel title="Repairs by status"><StatusChart data={m.repairStatuses}/></Panel>
      <Panel title="Worker workload"><Bars data={m.workload} name="Assigned complaints"/></Panel>
      <Panel title="Complaints by managing employee"><Bars data={m.managed} name="Complaints"/></Panel>
    </div>
  </>}</Ready></>
}
export function PersonalDashboard({performance=false}:{performance?:boolean}){
  const session=useSession().data!,worker=session.role==='WORKER'
  const complaints=useList('complaints'),repairs=useList('repairs'),categories=useList('categories'),links=useList('complaint-categories'),citizens=useList('citizens'),workers=useList('workers'),employees=useList('employees')
  return <><WorkspaceHero title={performance ? 'My Performance':worker ? 'My Operations':'Welcome, '+session.profile.FirstName} description={worker ? 'Review your assigned complaints and repair progress.':'Track your complaints and related repairs.'}>
    {worker ? <PageLink to="/repairs">My repairs</PageLink>:<Button asChild><Link to="/complaints/new"><Plus size={17}/> Submit complaint</Link></Button>}
  </WorkspaceHero><Ready queries={[complaints,repairs,categories,links,citizens,workers,employees]}>{(complaints,repairs,categories,links,citizens,workers,employees)=>{
    const completed=repairs.filter(r=>r.Status==='Completed')
    const rows=worker ? repairs : complaints
    return <><div className="stat-grid">
      <Stat name={worker ? 'Assigned complaints':'My complaints'} value={complaints.length} icon={ClipboardList}/>
      <Stat name={worker ? 'Pending repairs':'Pending complaints'} value={rows.filter(r=>r.Status==='Pending').length} icon={Hourglass} tone="amber"/>
      <Stat name="In progress" value={rows.filter(r=>r.Status==='In Progress').length} icon={Activity} tone="violet"/>
      <Stat name={worker ? 'Completed repairs':'Resolved complaints'} value={worker ? completed.length:complaints.filter(c=>c.Status==='Resolved').length} icon={CheckCircle2} tone="green"/>
    </div>
    {!performance && <Panel title="Recent complaints" action={<PageLink to="/complaints">View complaints</PageLink>}><DataTable compact rows={latest(complaints)} columns={complaintColumns({categories,'complaint-categories':links,citizens,workers,employees},false,true)}/></Panel>}
    {worker && <Panel title={performance ? 'Completed repairs':'Recent repairs'}><DataTable compact rows={latest(performance ? completed:repairs)} columns={repairColumns(workers,true)}/></Panel>}
    </>
  }}</Ready></>
}


