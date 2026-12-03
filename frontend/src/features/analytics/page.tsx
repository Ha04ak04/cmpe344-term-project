import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../services/api'
import { Bars,StatusChart } from '../../components/charts'
import { Empty,Field,PageHeader,Panel } from '../../components/shared'
import { Ready } from '../../components/ready'
import type { Count,PersonCount,StatusCount } from '../../types/model'

const definitions=[
  {id:'category',title:'Complaints per category',description:'Distinct complaints linked to each category. A complaint may appear in multiple categories.',chart:true,load:api.complaintsPerCategory},
  {id:'status',title:'Complaint status distribution',description:'Count and share of all complaints by status.',load:api.complaintsByStatus},
  {id:'completed',title:'Completed repairs per worker',description:'Completed repairs credited to the worker on each repair.',load:api.completedRepairsPerWorker},
  {id:'above-average',title:'Workers above average complaint load',description:'Workers above the mean assigned complaint count. The mean includes workers with zero assignments.',load:api.workersAboveAverage},
  {id:'employees',title:'Complaints per managing employee',description:'Complaints grouped by the managing employee on each record.',load:api.complaintsPerEmployee},
  {id:'citizens',title:'Complaints per citizen',description:'Submission counts for citizen profiles.',load:api.complaintsPerCitizen},
] satisfies {id:string;title:string;description:string;chart?:boolean;load:(signal:AbortSignal)=>Promise<Count[]>}[]
function Result({rows,chart=false}:{rows:(Count|StatusCount|PersonCount)[];chart?:boolean}){
  if(!rows.length)return <Empty description="No records meet this query’s criteria."/>
  if(chart)return <Bars data={rows} name="Complaints"/>
  const hasPercent='percentage' in rows[0],hasId='id' in rows[0]
  return <div className="table-scroll analytics-scroll"><table><thead><tr>{hasId && <th scope="col">ID</th>}<th scope="col">Name</th><th scope="col">Count</th>{hasPercent && <th scope="col">Share</th>}</tr></thead>
    <tbody>{rows.map((r,i)=><tr key={r.name+i}>{'id' in r && <td className="record-code">{r.id}</td>}<td>{r.name}</td><td className="metric-number">{r.value}</td>{'percentage' in r && <td><span className="analytics-share"><progress aria-label={r.name + ' share'} max={100} value={r.percentage}/><span className="metric-number">{r.percentage.toFixed(1)}%</span></span></td>}</tr>)}</tbody></table></div>
}
function AnalyticsSection({definition}:{definition:typeof definitions[number]}){
  const result=useQuery({queryKey:['analytics',definition.id],queryFn:({signal})=>definition.load(signal)})
  return <Panel title={definition.title} description={definition.description}><Ready queries={[result]}>{rows=><>{definition.id==='status' && <StatusChart data={rows}/>}<Result rows={rows} chart={definition.chart}/></>}</Ready></Panel>
}
function OpenRepairs(){
  const [threshold,setThreshold]=useState(1)
  const query=useQuery({queryKey:['analytics','open',threshold],queryFn:({signal})=>api.workersWithOpenRepairs(threshold,signal)})
  return <Panel className="analytics-wide" title="Workers above open repair threshold" description="Only repairs marked Pending or In Progress count toward the threshold.">
    <div className="panel-body"><Field label="More than this many open repairs"><input type="number" min="0" step="1" value={threshold} onChange={e=>setThreshold(Math.max(0,Math.floor(Number(e.target.value))))}/></Field></div>
    <Ready queries={[query]}>{rows=><Result rows={rows}/>}</Ready>
  </Panel>
}
export function AnalyticsPage(){
  return <><PageHeader title="Management Analytics" description="Review seven measures of complaint volume, repair progress, and municipal workload."/>
    <div className="two-grid analytics-grid">{definitions.map(d=><AnalyticsSection key={d.id} definition={d}/>)}<OpenRepairs/></div></>
}
