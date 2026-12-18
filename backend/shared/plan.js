export const categories = [
 ['AI & machine learning',2,['How neural networks learn','What is inference?','Why training data matters','How AI assistants work']],
 ['Software engineering & programming',2,['How APIs connect apps','What is version control?','How automated tests work','Understanding React components']],
 ['Humanoid robotics & innovation',2,['How robot balance works','Robot vision explained','Robotic hands and sensors','How robots navigate indoors']],
 ['Cybersecurity education',1,['Recognizing phishing','Why passkeys help','Keeping software updated','How backups protect data']],
 ['Cloud computing',1,['What is cloud storage?','How serverless computing works','Containers explained','What is a load balancer?']],
 ['Business technology & automation',1,['Automating repetitive workflows','How digital inventory works','What is a CRM?','How dashboards help teams']],
 ['AI software reviews & tutorials',1,['How to compare AI coding tools','Checking AI-generated answers','Using AI for brainstorming','How to evaluate an AI assistant']]
];
export const platforms=['facebook','instagram','tiktok','youtube'];
export function dailyPlan(date,target=10){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid date');
 if(!Number.isInteger(target)||target<1||target>50)throw Error('Invalid daily target');const day=Math.floor(Date.parse(date)/86400000);let i=0;
 const base=categories.flatMap(([category,count,topics])=>Array.from({length:count},(_,j)=>({id:`${date}-${String(++i).padStart(2,'0')}`,category,topic:topics[((day*count+j)%topics.length+topics.length)%topics.length],slot:i,platforms:[...platforms]})));
 return Array.from({length:target},(_,i)=>({...base[i%base.length],id:`${date}-${String(i+1).padStart(2,'0')}`,slot:i+1,topic:base[i%base.length].topic+` — distinct lesson ${i+1}`}));
}
