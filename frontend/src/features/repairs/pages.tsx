import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { Link,useNavigate,useParams,useSearchParams } from 'react-router-dom'
import { api } from '../../services/api'
import { useList,useRecord,useSession,useWrite } from '../../hooks/data'
import { Button } from '../../components/ui/button'
import { Confirm } from '../../components/ui/confirm'
import { DataTable,selectFilter } from '../../components/table'
import { Badge,PersonCell,Details,PageHeader,PageLink,Panel } from '../../components/shared'
import { Ready } from '../../components/ready'
import { RecordForm,formValues,optionalId,type FormField } from '../../components/record-form'
import { date } from '../../lib/format'
import { can,complaintCode,name,preview,repairCode,repairStatuses,type Complaint,type Repair,type RepairInput,type Worker } from '../../types/model'

const workerName=(workers:Worker[],id:number)=>workers.some(w=>w.WorkerID===id) ? name(workers.find(w=>w.WorkerID===id)) : '#'+id
export function repairColumns(workers:Worker[],compact=false):ColumnDef<Repair>[]{
  return [
    {header:'ID',accessorKey:'RepairID',cell:({row})=><Link className="record-link" to={'/repairs/'+row.original.RepairID}>{repairCode(row.original.RepairID)}</Link>},
    {header:'Complaint',accessorKey:'ComplaintID',cell:({row})=>row.original.ComplaintID===null ? 'Unlinked':complaintCode(row.original.ComplaintID)},
    {header:'Worker',id:'worker',accessorFn:r=>workerName(workers,r.WorkerID),cell:({getValue})=><PersonCell value={String(getValue())}/>},
    {header:'Description',accessorKey:'RepairDescription',cell:({row})=><span title={row.original.RepairDescription}>{preview(row.original.RepairDescription)}</span>},
    {header:'Status',accessorKey:'Status',cell:({row})=><Badge value={row.original.Status ?? 'Unset'}/>},
    {header:'Created',accessorKey:'CreatedAt',cell:({row})=>date(row.original.CreatedAt)},
    {header:'Updated',accessorKey:'UpdatedAt',cell:({row})=>date(row.original.UpdatedAt)},
    ...(!compact ? [{header:'Actions',id:'actions',cell:({row})=><PageLink to={'/repairs/'+row.original.RepairID}>View</PageLink>}] satisfies ColumnDef<Repair>[] : []),
  ]
}
export function RepairsPage(){
  const s=useSession().data!,manager=can(s.role,'management'),rows=useList('repairs'),workers=useList('workers')
  return <><PageHeader title={manager ? 'Repairs':'My Repairs'} description="Track repair records, worker assignments, and field progress.">
    {manager && <Button asChild><Link to="/repairs/new"><Plus size={17}/> New repair</Link></Button>}</PageHeader>
    <Ready queries={[rows,workers]}>{(rows,workers)=><Panel><DataTable rows={[...rows].sort((a,b)=>(b.CreatedAt ?? '').localeCompare(a.CreatedAt ?? ''))} columns={repairColumns(workers)}
      search={r=>[repairCode(r.RepairID),r.ComplaintID!==null ? complaintCode(r.ComplaintID):'',r.RepairDescription,workerName(workers,r.WorkerID)].join(' ')}
      filters={[
        selectFilter<Repair>('status','All statuses',[...repairStatuses.map(v=>[v,v] as [string,string]),['Unset','Unset']],r=>r.Status ?? 'Unset'),
        ...(manager ? [selectFilter<Repair>('worker','All workers',workers.map(w=>[String(w.WorkerID),name(w)]),r=>r.WorkerID)] : []),
        selectFilter<Repair>('linked','Complaint link',[['linked','Linked'],['none','Unlinked']],r=>r.ComplaintID===null ? 'none':'linked'),
      ]}/></Panel>}</Ready></>
}
export function RepairFormPage({edit=false}:{edit?:boolean}){
  const id=Number(useParams().id)
  return edit ? <Edit id={id}/> : <RepairFormData/>
}
function Edit({id}:{id:number}){
  const row=useRecord('repairs',id)
  return <Ready queries={[row]}>{row=><RepairFormData row={row}/>}</Ready>
}
function RepairFormData({row}:{row?:Repair}){
  const workers=useList('workers'),complaints=useList('complaints')
  const [params]=useSearchParams()
  return <Ready queries={[workers,complaints]}>{(workers,complaints)=><RepairForm key={row?.RepairID ?? 'new'} row={row} workers={workers} complaints={complaints} initial={params.get('complaint')}/>}</Ready>
}
function RepairForm({row,workers,complaints,initial}:{row?:Repair;workers:Worker[];complaints:Complaint[];initial:string|null}){
  const nav=useNavigate(),manager=can(useSession().data!.role,'management')
  const write=useWrite((input:RepairInput)=>api.saveRepair(input,row?.RepairID),row ? 'Repair updated':'Repair created',r=>nav('/repairs/'+r.RepairID))
  const statuses=manager ? [...repairStatuses] : [...new Set([row?.Status,...(row?.Status==='In Progress' ? ['Completed' as const] : row?.Status==='Pending' || row?.Status===null ? ['In Progress' as const] : [])])].filter(s=>s!=null)
  const fields:FormField[]=[{key:'RepairDescription',label:'Repair description',type:'textarea',required:true,max:65535}]
  if(manager) fields.push({key:'ComplaintID',label:'Associated complaint',emptyLabel:'Unlinked',options:complaints.map(c=>[String(c.ComplaintID),complaintCode(c.ComplaintID)+' · '+preview(c.ComplaintText)])},{key:'WorkerID',label:'Assigned worker',required:true,options:workers.map(w=>[String(w.WorkerID),name(w)])})
  fields.push({key:'Status',label:'Status',required:!manager && row?.Status!==null,emptyLabel:'Unset',options:statuses.map(s=>[s,s])})
  return <><PageHeader title={row ? 'Edit repair':'Create repair'} description="Record the work and track its status independently of the complaint."/>
    <Panel title="Repair information" className="form-panel"><RecordForm fields={fields} initial={formValues(row ?? {ComplaintID:complaints.some(c=>String(c.ComplaintID)===initial) ? initial : null,Status:'Pending'})}
      busy={write.isPending} cancel={()=>nav(row ? '/repairs/'+row.RepairID:'/repairs')} submit={v=>write.mutate({ComplaintID:manager ? optionalId(v.ComplaintID):row!.ComplaintID,WorkerID:manager ? Number(v.WorkerID):row!.WorkerID,RepairDescription:v.RepairDescription,Status:(v.Status || null) as Repair['Status']})}/></Panel></>
}
export function RepairDetailPage(){
  const id=Number(useParams().id),row=useRecord('repairs',id),workers=useList('workers'),complaints=useList('complaints')
  return <Ready queries={[row,workers,complaints]}>{(row,workers,complaints)=><RepairDetail row={row} workers={workers} complaints={complaints}/>}</Ready>
}
function RepairDetail({row,workers,complaints}:{row:Repair;workers:Worker[];complaints:Complaint[]}){
  const nav=useNavigate(),manager=can(useSession().data!.role,'management')
  const remove=useWrite(()=>api.remove('repairs',row.RepairID),'Repair deleted',()=>nav('/repairs'))
  return <><PageHeader title={repairCode(row.RepairID)} description="Repair details and assignment">
    <PageLink to={'/repairs/'+row.RepairID+'/edit'}>Edit repair</PageLink>
    {manager && <Confirm trigger={<Button variant="danger" disabled={remove.isPending}>Delete repair</Button>} title="Delete repair?" description="The repair record will be removed." accept="Delete repair" onAccept={()=>remove.mutate()}/>}
  </PageHeader><Panel title="Repair details"><div className="panel-body"><Badge value={row.Status ?? 'Unset'}/><p className="prose-copy">{row.RepairDescription}</p><Details entries={[
    ['Associated complaint',row.ComplaintID===null ? 'Unlinked':complaints.some(c=>c.ComplaintID===row.ComplaintID) ? <Link className="record-link" to={'/complaints/'+row.ComplaintID}>{complaintCode(row.ComplaintID)}</Link>:complaintCode(row.ComplaintID)],
    ['Assigned worker',workerName(workers,row.WorkerID)],['Created',date(row.CreatedAt,true)],['Updated',date(row.UpdatedAt,true)],
  ]}/></div></Panel></>
}

