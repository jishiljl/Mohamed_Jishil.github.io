// Run with Node 20+ to rebuild the offline activity data from public GitHub pages.
import {writeFile,rename} from 'node:fs/promises'
const user='jishiljl'
async function get(url){
  const response=await fetch(url,{headers:{'User-Agent':'jishil-portfolio','Accept-Language':'en'},signal:AbortSignal.timeout(20000)})
  if(!response.ok) throw Error(url+' returned '+response.status)
  return response
}
const api=async path=>(await get('https://api.github.com/'+path)).json()
const page=await (await get('https://github.com/users/'+user+'/contributions')).text()
const counts=Object.fromEntries([...page.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>([\d,]+|No) contribution/g)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
const days=[...page.matchAll(/data-date="([^"]+)"\s+id="([^"]+)" data-level="(\d)"/g)].map(([,date,id,level])=>[date,+level,counts[id]]).sort()
if(days.length<365 || days.length>371 || days.some(d=>d[2]===undefined)) throw Error('Unexpected GitHub calendar format')
const repos=await api('users/'+user+'/repos?per_page=100')
const totals={}
for(const repo of repos){
  const usage=await api('repos/'+repo.full_name+'/languages')
  for(const [lang,size] of Object.entries(usage)) totals[lang]=(totals[lang]||0)+size
}
const languages=Object.entries(totals).sort((a,b)=>b[1]-a[1])
if(!languages.length) throw Error('No language data returned')
if(languages.length>5) languages.push(['Other',languages.splice(4).reduce((n,l)=>n+l[1],0)])
const count=async type=>(await api('search/issues?q=author:'+user+'+type:'+type+'&per_page=1')).total_count
const stats={PRs:await count('pr'),issues:await count('issue'),repos:repos.length}
const file=new URL('./activity.js',import.meta.url)
const temp=new URL('./activity.js.tmp',import.meta.url)
await writeFile(temp,'const activity = '+JSON.stringify(days)+'\nconst usage = '+JSON.stringify(languages)+'\nconst stats = '+JSON.stringify(stats)+'\n')
await rename(temp,file)
console.log(days.at(-1)[0],stats,languages)
